interface VercelHeaderEntry {
  key: string;
  value: string;
}

interface VercelHeaderRule {
  source: string;
  headers: VercelHeaderEntry[];
}

const ALL_PATHS_SOURCE = "/(.*)";

/** Headers `vercel.json` sends on every path, keyed by lowercase name. */
export function readHeaderMap(vercelConfig: {
  headers?: VercelHeaderRule[];
}): Map<string, string> {
  const rule = vercelConfig.headers?.find(
    (candidate) => candidate.source === ALL_PATHS_SOURCE,
  );
  if (!rule)
    throw new Error(`vercel.json has no header rule for "${ALL_PATHS_SOURCE}"`);
  return new Map(
    rule.headers.map(({ key, value }) => [key.toLowerCase(), value]),
  );
}

/** `max-age` of an HSTS value in seconds, or 0 when it is missing. */
export function readHstsMaxAge(value: string | undefined): number {
  const match = value?.match(/max-age=(\d+)/i);
  return match?.[1] ? Number(match[1]) : 0;
}
