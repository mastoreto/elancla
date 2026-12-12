export interface YouVersionConfig {
  appKey: string;
  versionId: number;
}

interface YouVersionEnv {
  PUBLIC_YOUVERSION_APP_KEY?: string | undefined;
  PUBLIC_YOUVERSION_BIBLE_ID?: string | undefined;
}

/**
 * The YouVersion settings, or `null` when either is missing or the Bible id is not a number: the
 * page then keeps showing only the reference, as before the in-page reader existed.
 */
export function readYouVersionConfig(
  env: YouVersionEnv
): YouVersionConfig | null {
  const appKey = env.PUBLIC_YOUVERSION_APP_KEY?.trim();
  const versionId = Number(env.PUBLIC_YOUVERSION_BIBLE_ID?.trim());
  if (!appKey || !Number.isInteger(versionId) || versionId <= 0) return null;
  return { appKey, versionId };
}
