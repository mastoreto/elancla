export interface YouVersionConfig {
  appKey: string;
  versionId: number;
}

/**
 * The YouVersion settings, or `null` when the key is blank or the Bible id is not a number: the
 * passage text is then not shown and "mark as read" works as before. Both are public by design
 * (YouVersion docs): the App Key identifies the app, it is not a secret.
 */
export function resolveYouVersionConfig(
  appKey: string | undefined,
  bibleId: string | undefined
): YouVersionConfig | null {
  const key = appKey?.trim() ?? '';
  const versionId = Number(bibleId?.trim());
  if (key === '' || !Number.isInteger(versionId) || versionId <= 0) return null;
  return { appKey: key, versionId };
}

export const youversionConfig = resolveYouVersionConfig(
  process.env.EXPO_PUBLIC_YOUVERSION_APP_KEY,
  process.env.EXPO_PUBLIC_YOUVERSION_BIBLE_ID
);
