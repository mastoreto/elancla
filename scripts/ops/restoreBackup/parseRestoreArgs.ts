import { parseArgs } from "node:util";

export interface RestoreArguments {
  file: string;
  identityPath: string;
  targetUrl: string;
}

export const RESTORE_USAGE =
  "Usage: bun run ops:restore -- --file <path or s3://bucket/key> --identity <age private key file> --target <empty DATABASE_URL>";

/** Reads the CLI flags; throws with the usage text when one is missing. */
export function parseRestoreArgs(argv: string[]): RestoreArguments {
  const { values } = parseArgs({
    args: argv,
    options: {
      file: { type: "string" },
      identity: { type: "string" },
      target: { type: "string" },
    },
  });
  if (!values.file || !values.identity || !values.target) {
    throw new Error(RESTORE_USAGE);
  }
  return {
    file: values.file,
    identityPath: values.identity,
    targetUrl: values.target,
  };
}
