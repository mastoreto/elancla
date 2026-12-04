import { runTool } from "../runTool";
import {
  parseTableCounts,
  TABLE_COUNTS_SQL,
  type TableCounts,
} from "./tableCounts";

async function query(databaseUrl: string, sql: string): Promise<string> {
  const result = await runTool({
    requires: ["psql"],
    script:
      'psql "$QUERY_DATABASE_URL" --no-psqlrc --quiet --tuples-only --no-align --set ON_ERROR_STOP=1 --command "$QUERY_SQL"',
    env: { QUERY_DATABASE_URL: databaseUrl, QUERY_SQL: sql },
  });
  if (result.exitCode !== 0)
    throw new Error(`psql failed: ${result.stderr.trim()}`);
  return new TextDecoder().decode(result.stdout).trim();
}

/** Row counts of every table of the public schema. */
export async function readTableCounts(
  databaseUrl: string,
): Promise<TableCounts> {
  return parseTableCounts(await query(databaseUrl, TABLE_COUNTS_SQL));
}

/** Same server and credentials, another database. */
export function withDatabaseName(databaseUrl: string, name: string): string {
  const url = new URL(databaseUrl);
  url.pathname = `/${name}`;
  return url.toString();
}

export async function createDatabase(
  adminUrl: string,
  name: string,
): Promise<void> {
  await query(adminUrl, `CREATE DATABASE "${name}"`);
}

export async function dropDatabase(
  adminUrl: string,
  name: string,
): Promise<void> {
  await query(adminUrl, `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
}

const SERVER_VERSION_NUM_DIVISOR = 10_000;

/** Major version of the server (16, 17...), so pg_dump and pg_restore can match it. */
export async function readServerMajorVersion(
  databaseUrl: string,
): Promise<number> {
  const versionNumber = Number(
    await query(databaseUrl, "SHOW server_version_num"),
  );
  return Math.floor(versionNumber / SERVER_VERSION_NUM_DIVISOR);
}
