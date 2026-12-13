import type { YouVersionConfig } from '../../config';

const YOUVERSION_API = 'https://api.youversion.com/v1';
const APP_KEY_HEADER = 'X-YVP-App-Key';

/**
 * Bible text straight from YouVersion: the one exception to "the app only talks to our BFF"
 * (D-63, see D-66). Display only: nothing is stored, and the only cache is the HTTP one.
 */
export class YouVersionError extends Error {
  constructor(readonly status: number) {
    super(`YouVersion responded ${status}`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** The text of a `passages` response, or `null` when it has none. */
export function parsePassageText(body: unknown): string | null {
  if (!isRecord(body) || typeof body.content !== 'string') return null;
  const text = body.content.trim();
  return text === '' ? null : text;
}

/** The version's copyright, or its longer promotional text when the short one is empty. */
export function parseCopyright(body: unknown): string | null {
  if (!isRecord(body)) return null;
  for (const field of [body.copyright, body.promotional_content]) {
    if (typeof field === 'string' && field.trim() !== '') return field.trim();
  }
  return null;
}

async function getJson(
  config: YouVersionConfig,
  path: string,
  signal: AbortSignal
): Promise<unknown> {
  const response = await fetch(`${YOUVERSION_API}${path}`, {
    headers: { [APP_KEY_HEADER]: config.appKey, Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new YouVersionError(response.status);
  return response.json();
}

/** Plain text of one USFM reference (a single chapter at most: the API rejects cross-chapter ranges). */
export async function fetchPassageText(
  config: YouVersionConfig,
  usfm: string,
  signal: AbortSignal
): Promise<string> {
  const body = await getJson(
    config,
    `/bibles/${config.versionId}/passages/${encodeURIComponent(usfm)}?format=text`,
    signal
  );
  const text = parsePassageText(body);
  if (text === null) throw new YouVersionError(204);
  return text;
}

/** The attribution that must accompany the text; throws when the version has none. */
export async function fetchCopyright(
  config: YouVersionConfig,
  signal: AbortSignal
): Promise<string> {
  const body = await getJson(config, `/bibles/${config.versionId}`, signal);
  const copyright = parseCopyright(body);
  if (copyright === null) throw new YouVersionError(204);
  return copyright;
}
