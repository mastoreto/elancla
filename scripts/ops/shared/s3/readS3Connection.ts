const DEFAULT_REGION = "us-east-1";
const B2_ENDPOINT_PATTERN = /^https?:\/\/s3\.([^.]+)\.backblazeb2\.com/;

export interface S3Connection {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** Backblaze B2 signs with the region embedded in its endpoint; other endpoints use the default. */
export function deriveRegion(endpoint: string): string {
  return endpoint.match(B2_ENDPOINT_PATTERN)?.[1] ?? DEFAULT_REGION;
}

/** The backup bucket connection from the same variables the backup workflow uses. */
export function readS3Connection(
  env: Record<string, string | undefined>,
): S3Connection {
  const endpoint = env.BACKUP_S3_ENDPOINT;
  const accessKeyId = env.BACKUP_S3_KEY_ID;
  const secretAccessKey = env.BACKUP_S3_SECRET;
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Reading from S3 needs BACKUP_S3_ENDPOINT, BACKUP_S3_KEY_ID and BACKUP_S3_SECRET.",
    );
  }
  return {
    endpoint,
    region: deriveRegion(endpoint),
    accessKeyId,
    secretAccessKey,
  };
}
