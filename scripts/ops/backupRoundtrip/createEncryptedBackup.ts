import { runTool } from "../shared/runTool";

/** pg_dump arguments of the production backup; backup.yml must use the same ones. */
export const PG_DUMP_ARGUMENTS = "--format=custom --schema=public --no-owner";
/** Every plain pg_dump custom-format file starts with these bytes; an encrypted one never does. */
export const PLAIN_DUMP_MAGIC = "PGDMP";

/** pg_dump of the source database, then age to the recipient. Both stay in memory, never on disk. */
export async function createEncryptedBackup(
  sourceUrl: string,
  recipient: string,
  postgresMajor?: number,
): Promise<Uint8Array> {
  const dump = await runTool({
    requires: ["pg_dump"],
    script: `pg_dump ${PG_DUMP_ARGUMENTS} "$SOURCE_URL"`,
    env: { SOURCE_URL: sourceUrl },
    postgresMajor,
  });
  if (dump.exitCode !== 0)
    throw new Error(`pg_dump failed: ${dump.stderr.trim()}`);
  const encrypted = await runTool({
    requires: ["age"],
    script: 'age -r "$RECIPIENT"',
    stdin: dump.stdout,
    env: { RECIPIENT: recipient },
  });
  if (encrypted.exitCode !== 0)
    throw new Error(`age failed: ${encrypted.stderr.trim()}`);
  return encrypted.stdout;
}
