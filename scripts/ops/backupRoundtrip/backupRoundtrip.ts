// Proves the backup chain end to end against the local stack (db-test + SeaweedFS instead of B2):
//   dump -> age -> upload -> download -> decrypt -> restore into a NEW temporary database -> compare.
// It also proves that a backup cannot be read without the private key. It never modifies `ancla`:
// it only reads it, and everything it creates (databases, bucket, keys) is deleted at the end.
//   bun run test:infra && bun run test:db && bun run ops:backup-roundtrip
import { randomBytes } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { KEY_TABLES, restoreBackup } from "../restoreBackup";
import {
  compareTableCounts,
  createDatabase,
  dropDatabase,
  readServerMajorVersion,
  readTableCounts,
  withDatabaseName,
} from "../shared/postgres";
import { createS3Storage, type S3Connection } from "../shared/s3";
import { generateAgeKeypair } from "./ageKeypair";
import {
  createEncryptedBackup,
  PLAIN_DUMP_MAGIC,
} from "./createEncryptedBackup";

const FAILURE_CODE = 1;
const PRIVATE_FILE_MODE = 0o600;
const DEFAULT_ADMIN_URL = "postgresql://ancla:ancla@localhost:5434/ancla";
// Bootstrap (admin) identity of docker/seaweedfs/s3.json: a development credential, not a secret.
const LOCAL_S3: S3Connection = {
  endpoint: Bun.env.S3_ENDPOINT ?? "http://localhost:9000",
  region: "us-east-1",
  accessKeyId: "ancla-bootstrap-key",
  secretAccessKey: "ancla-bootstrap-secret",
};

function step(message: string): void {
  console.info(`  ok  ${message}`);
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`Roundtrip check failed: ${message}`);
}

async function expectRejection(
  action: () => Promise<unknown>,
  expected: string,
): Promise<void> {
  try {
    await action();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    assert(
      message.includes(expected),
      `expected an error containing "${expected}", got: ${message}`,
    );
    return;
  }
  throw new Error(
    `Roundtrip check failed: expected an error containing "${expected}"`,
  );
}

async function runRoundtrip(
  cleanup: Array<() => Promise<void>>,
): Promise<void> {
  const adminUrl = Bun.env.ROUNDTRIP_ADMIN_URL ?? DEFAULT_ADMIN_URL;
  const suffix = randomBytes(4).toString("hex");

  // pg_restore must not be older than the dump nor the dump newer than the server: use the
  // client that matches the local server (production is on 17, the default of the tools).
  const postgresMajor = await readServerMajorVersion(adminUrl);
  const sourceCounts = await readTableCounts(adminUrl);
  for (const table of KEY_TABLES) {
    assert(
      table in sourceCounts,
      `the source has no ${table} table (run bun run test:db first)`,
    );
  }
  step(
    `source database read (${Object.keys(sourceCounts).length} tables, untouched)`,
  );

  const workDirectory = await mkdtemp(join(tmpdir(), "ancla-roundtrip-"));
  cleanup.push(() => rm(workDirectory, { recursive: true, force: true }));
  const [rightKey, otherKey] = await Promise.all([
    generateAgeKeypair(),
    generateAgeKeypair(),
  ]);
  const rightKeyPath = join(workDirectory, "right.key");
  const otherKeyPath = join(workDirectory, "other.key");
  await writeFile(rightKeyPath, rightKey.identityFile, {
    mode: PRIVATE_FILE_MODE,
  });
  await writeFile(otherKeyPath, otherKey.identityFile, {
    mode: PRIVATE_FILE_MODE,
  });
  step(
    "throwaway age key pairs generated (the right one and an unrelated one)",
  );

  const encrypted = await createEncryptedBackup(
    adminUrl,
    rightKey.publicKey,
    postgresMajor,
  );
  assert(
    !new TextDecoder()
      .decode(encrypted.slice(0, PLAIN_DUMP_MAGIC.length))
      .startsWith(PLAIN_DUMP_MAGIC),
    "the uploaded bytes look like a plain pg_dump",
  );
  step(
    `dump encrypted with the public key (${encrypted.length} bytes, no plain dump on disk)`,
  );

  const storage = createS3Storage(LOCAL_S3);
  const bucket = `ancla-backups-roundtrip-${suffix}`;
  const key = `daily/${new Date().toISOString().slice(0, 10)}.dump.age`;
  await storage.createBucket(bucket);
  cleanup.push(() => storage.deleteBucket(bucket));
  await storage.putObject(bucket, key, encrypted);
  cleanup.push(() => storage.deleteObject(bucket, key));
  step(`uploaded to s3://${bucket}/${key}`);

  const restoredName = `ancla_restore_${suffix}`;
  await createDatabase(adminUrl, restoredName);
  cleanup.push(() => dropDatabase(adminUrl, restoredName));
  const restoredUrl = withDatabaseName(adminUrl, restoredName);
  const report = await restoreBackup({
    file: `s3://${bucket}/${key}`,
    identityPath: rightKeyPath,
    targetUrl: restoredUrl,
    s3Connection: LOCAL_S3,
    postgresMajor,
  });
  step(
    `restored into the empty database ${restoredName}: ${report.migrateStatus}`,
  );
  const differences = compareTableCounts(sourceCounts, report.tableCounts);
  assert(
    differences.length === 0,
    `table counts differ: ${differences.join("; ")}`,
  );
  step(
    `every table count matches the source; key tables ${JSON.stringify(report.keyTableCounts)}`,
  );

  await expectRejection(
    () =>
      restoreBackup({
        file: `s3://${bucket}/${key}`,
        identityPath: rightKeyPath,
        targetUrl: restoredUrl,
        s3Connection: LOCAL_S3,
        postgresMajor,
      }),
    "Refusing to restore",
  );
  step("restoring over a database that already has tables is refused");

  const deniedName = `ancla_denied_${suffix}`;
  await createDatabase(adminUrl, deniedName);
  cleanup.push(() => dropDatabase(adminUrl, deniedName));
  const deniedUrl = withDatabaseName(adminUrl, deniedName);
  await expectRejection(
    () =>
      restoreBackup({
        file: `s3://${bucket}/${key}`,
        identityPath: otherKeyPath,
        targetUrl: deniedUrl,
        s3Connection: LOCAL_S3,
        postgresMajor,
      }),
    "Cannot decrypt the backup",
  );
  await expectRejection(
    () =>
      restoreBackup({
        file: `s3://${bucket}/${key}`,
        identityPath: join(workDirectory, "missing.key"),
        targetUrl: deniedUrl,
        s3Connection: LOCAL_S3,
        postgresMajor,
      }),
    "Identity file not found",
  );
  const leftovers = Object.keys(await readTableCounts(deniedUrl));
  assert(leftovers.length === 0, "a failed decryption left tables behind");
  step(
    "without the private key (or with another one) the backup cannot be read, nothing is restored",
  );
}

console.info("Backup roundtrip against the local stack");
const cleanup: Array<() => Promise<void>> = [];
let failure: unknown;
try {
  await runRoundtrip(cleanup);
} catch (error) {
  failure = error;
} finally {
  // Reverse order: the objects before their bucket, the databases and keys after their use.
  for (const undo of cleanup.reverse()) {
    await undo().catch((error: unknown) =>
      console.error("cleanup failed:", error),
    );
  }
}
if (failure) {
  console.error(failure instanceof Error ? failure.message : failure);
  process.exit(FAILURE_CODE);
}
console.info(
  "Roundtrip OK: a backup restores into an empty database and needs the private key.",
);
