// Restores an encrypted backup into an EMPTY database and verifies it:
//   bun run ops:restore -- --file <path or s3://bucket/key> --identity <age key> --target <url>
// Runs age and pg_restore locally when installed and in a container otherwise (see runTool).
import { resolve } from "node:path";
import { readTableCounts, type TableCounts } from "../shared/postgres";
import { runTool } from "../shared/runTool";
import type { S3Connection } from "../shared/s3";
import { parseRestoreArgs } from "./parseRestoreArgs";
import { readBackupBytes } from "./readBackupBytes";

const DB_PACKAGE_DIRECTORY = resolve(import.meta.dir, "../../../packages/db");
/** Tables whose counts the report always shows: the heart of the product's data. */
export const KEY_TABLES = [
  "organizations",
  "users",
  "content_revisions",
] as const;
const FAILURE_CODE = 1;

export interface RestoreBackupOptions {
  /** Encrypted backup: local path or `s3://bucket/key`. */
  file: string;
  /** age private key file. */
  identityPath: string;
  /** Connection string of an empty database. */
  targetUrl: string;
  /** Overrides the BACKUP_S3_* variables when `file` is an S3 URL. */
  s3Connection?: S3Connection;
  /** PostgreSQL client major for the container; defaults to 17 (Supabase). Match the target. */
  postgresMajor?: number;
}

export interface RestoreReport {
  tableCounts: TableCounts;
  keyTableCounts: Record<(typeof KEY_TABLES)[number], number>;
  migrateStatus: string;
}

async function assertEmptyDatabase(targetUrl: string): Promise<void> {
  const counts = await readTableCounts(targetUrl);
  const tables = Object.keys(counts);
  if (tables.length > 0) {
    throw new Error(
      `Refusing to restore: the target database already has ${tables.length} tables in public (${tables.slice(0, 3).join(", ")}...). Use an empty database.`,
    );
  }
}

async function decrypt(
  ciphertext: Uint8Array,
  identityPath: string,
): Promise<Uint8Array> {
  if (!(await Bun.file(identityPath).exists())) {
    throw new Error(`Identity file not found: ${identityPath}`);
  }
  const result = await runTool({
    requires: ["age"],
    script: 'age --decrypt -i "$IDENTITY_FILE"',
    stdin: ciphertext,
    files: { IDENTITY_FILE: identityPath },
  });
  if (result.exitCode !== 0) {
    throw new Error(
      `Cannot decrypt the backup with that key: ${result.stderr.trim()}`,
    );
  }
  return result.stdout;
}

/**
 * The dump of `--schema=public` carries `CREATE SCHEMA public` and its comment, but every Postgres
 * (and Supabase) already has that schema, so both entries are left out of the restore list.
 * The dump goes through a tmpfs directory because pg_restore needs a seekable file for -L.
 */
const RESTORE_SCRIPT = `
set -eu
work="$(mktemp -d /dev/shm/ancla-restore.XXXXXX)"
trap 'rm -rf "$work"' EXIT
cat > "$work/dump"
pg_restore --list "$work/dump" | grep -v -E ' (SCHEMA - public|COMMENT - SCHEMA public) ' > "$work/list"
# --no-owner: the objects belong to the user that restores, not to the original owner.
pg_restore --no-owner --exit-on-error --use-list "$work/list" --dbname "$TARGET_URL" "$work/dump"
`;

async function loadDump(
  dump: Uint8Array,
  targetUrl: string,
  postgresMajor?: number,
): Promise<void> {
  const result = await runTool({
    requires: ["pg_restore"],
    script: RESTORE_SCRIPT,
    stdin: dump,
    env: { TARGET_URL: targetUrl },
    postgresMajor,
  });
  if (result.exitCode !== 0)
    throw new Error(`pg_restore failed: ${result.stderr.trim()}`);
}

async function readMigrateStatus(targetUrl: string): Promise<string> {
  const process = Bun.spawn(["bun", "run", "prisma", "migrate", "status"], {
    cwd: DB_PACKAGE_DIRECTORY,
    env: { ...Bun.env, DATABASE_MIGRATION_URL: targetUrl },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ]);
  const output = `${stdout}${stderr}`.trim();
  if (exitCode !== 0 || !output.includes("Database schema is up to date")) {
    throw new Error(
      `The restored database is not up to date with the migrations:\n${output}`,
    );
  }
  return "Database schema is up to date";
}

function pickKeyTables(counts: TableCounts): RestoreReport["keyTableCounts"] {
  const keyCounts = {} as RestoreReport["keyTableCounts"];
  for (const table of KEY_TABLES) {
    const count = counts[table];
    if (count === undefined)
      throw new Error(`The restored database has no ${table} table.`);
    keyCounts[table] = count;
  }
  return keyCounts;
}

/** Downloads, decrypts and restores a backup, then checks migrations and key table counts. */
export async function restoreBackup(
  options: RestoreBackupOptions,
): Promise<RestoreReport> {
  await assertEmptyDatabase(options.targetUrl);
  const ciphertext = await readBackupBytes(options.file, options.s3Connection);
  const dump = await decrypt(ciphertext, options.identityPath);
  await loadDump(dump, options.targetUrl, options.postgresMajor);
  const migrateStatus = await readMigrateStatus(options.targetUrl);
  const tableCounts = await readTableCounts(options.targetUrl);
  return {
    tableCounts,
    keyTableCounts: pickKeyTables(tableCounts),
    migrateStatus,
  };
}

if (import.meta.main) {
  try {
    const { file, identityPath, targetUrl } = parseRestoreArgs(
      Bun.argv.slice(2),
    );
    const report = await restoreBackup({ file, identityPath, targetUrl });
    console.info(`OK: ${report.migrateStatus}.`);
    console.info("Key tables:", JSON.stringify(report.keyTableCounts));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(FAILURE_CODE);
  }
}
