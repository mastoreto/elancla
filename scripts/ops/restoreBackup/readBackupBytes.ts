import {
  createS3Storage,
  parseS3Url,
  readS3Connection,
  type S3Connection,
} from "../shared/s3";

/** The encrypted backup, from an `s3://bucket/key` URL (BACKUP_S3_* variables) or a local file. */
export async function readBackupBytes(
  file: string,
  s3Connection?: S3Connection,
): Promise<Uint8Array> {
  const location = parseS3Url(file);
  if (location) {
    const storage = createS3Storage(s3Connection ?? readS3Connection(Bun.env));
    return storage.getObject(location.bucket, location.key);
  }
  const local = Bun.file(file);
  if (!(await local.exists()))
    throw new Error(`Backup file not found: ${file}`);
  return local.bytes();
}
