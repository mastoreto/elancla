const S3_URL_PATTERN = /^s3:\/\/([^/]+)\/(.+)$/;

export interface S3ObjectLocation {
  bucket: string;
  key: string;
}

/** Splits `s3://bucket/some/key` into its parts; undefined when `value` is not an S3 URL. */
export function parseS3Url(value: string): S3ObjectLocation | undefined {
  const match = value.match(S3_URL_PATTERN);
  if (!match?.[1] || !match[2]) return undefined;
  return { bucket: match[1], key: match[2] };
}
