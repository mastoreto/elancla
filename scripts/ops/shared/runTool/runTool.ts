/** Supabase runs PostgreSQL 17, so the backup tools default to that client. */
export const DEFAULT_POSTGRES_MAJOR = 17;
const CONTAINER_FILES_DIRECTORY = "/run/ops-files";

export interface RunToolOptions {
  /** Programs the script calls. If all are installed they run locally; otherwise in a container. */
  requires: readonly string[];
  /** Shell script (`sh -c`). Pass secrets through `env`, never interpolated in the script. */
  script: string;
  stdin?: Uint8Array;
  /** Environment variables for the script. */
  env?: Record<string, string>;
  /** Environment variable name -> host path of a file the script reads (mounted read-only). */
  files?: Record<string, string>;
  /**
   * Major version of the PostgreSQL client in the container. pg_dump and pg_restore must match the
   * server they talk to; ignored when the programs run locally.
   */
  postgresMajor?: number;
}

export interface ToolResult {
  exitCode: number;
  stdout: Uint8Array;
  stderr: string;
}

async function spawnAndCollect(
  command: string[],
  env: Record<string, string>,
  stdin?: Uint8Array,
): Promise<ToolResult> {
  const process = Bun.spawn(command, {
    env: { ...Bun.env, ...env },
    stdin: stdin ?? "ignore",
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout)
      .arrayBuffer()
      .then((buffer) => new Uint8Array(buffer)),
    new Response(process.stderr).text(),
    process.exited,
  ]);
  return { exitCode, stdout, stderr };
}

function toolsImageFor(postgresMajor: number): {
  tag: string;
  dockerfile: string;
} {
  return {
    tag: `ancla-ops-tools:pg${postgresMajor}`,
    // Alpine ships age, age-keygen, psql, pg_dump and pg_restore.
    dockerfile: `FROM alpine:3.24\nRUN apk add --no-cache age postgresql${postgresMajor}-client\n`,
  };
}

async function ensureToolsImage(image: {
  tag: string;
  dockerfile: string;
}): Promise<void> {
  const inspect = await spawnAndCollect(
    ["docker", "image", "inspect", image.tag],
    {},
  );
  if (inspect.exitCode === 0) return;
  const build = await spawnAndCollect(
    ["docker", "build", "--quiet", "-t", image.tag, "-"],
    {},
    new TextEncoder().encode(image.dockerfile),
  );
  if (build.exitCode !== 0) {
    throw new Error(
      `Cannot build the ${image.tag} image: ${build.stderr.trim()}`,
    );
  }
}

function runLocally(options: RunToolOptions): Promise<ToolResult> {
  return spawnAndCollect(
    ["sh", "-c", options.script],
    { ...options.env, ...options.files },
    options.stdin,
  );
}

async function runInContainer(options: RunToolOptions): Promise<ToolResult> {
  const image = toolsImageFor(options.postgresMajor ?? DEFAULT_POSTGRES_MAJOR);
  await ensureToolsImage(image);
  const env = options.env ?? {};
  const files = Object.entries(options.files ?? {});
  const fileEnv = Object.fromEntries(
    files.map(([name]) => [name, `${CONTAINER_FILES_DIRECTORY}/${name}`]),
  );
  // `-e NAME` (no value) copies the variable from this process, so secrets stay out of argv.
  const envFlags = [...Object.keys(env), ...Object.keys(fileEnv)].flatMap(
    (name) => ["-e", name],
  );
  const mountFlags = files.flatMap(([name, hostPath]) => [
    "-v",
    `${hostPath}:${CONTAINER_FILES_DIRECTORY}/${name}:ro`,
  ]);
  return spawnAndCollect(
    [
      "docker",
      "run",
      "--rm",
      "-i",
      // The databases of the local stack are published on localhost.
      "--network",
      "host",
      ...envFlags,
      ...mountFlags,
      image.tag,
      "sh",
      "-c",
      options.script,
    ],
    { ...env, ...fileEnv },
    options.stdin,
  );
}

/** Runs a shell script with the backup tools, locally when installed and in a container if not. */
export function runTool(options: RunToolOptions): Promise<ToolResult> {
  const installedLocally = options.requires.every(
    (program) => Bun.which(program) !== null,
  );
  return installedLocally ? runLocally(options) : runInContainer(options);
}
