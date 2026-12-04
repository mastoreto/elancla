import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { PG_DUMP_ARGUMENTS } from "./createEncryptedBackup";

describe("backup.yml", () => {
  test("dumps with the same pg_dump arguments the roundtrip proves restorable", async () => {
    const workflow = await Bun.file(
      resolve(import.meta.dir, "../../../.github/workflows/backup.yml"),
    ).text();
    const normalized = workflow.replace(/\\?\n/g, " ").replace(/\s+/g, " ");
    expect(normalized).toContain(
      `pg_dump" ${PG_DUMP_ARGUMENTS} "$DATABASE_BACKUP_URL"`,
    );
  });
});
