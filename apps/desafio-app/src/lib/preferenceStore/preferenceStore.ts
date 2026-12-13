import * as SecureStore from 'expo-secure-store';

/*
 * Small choices kept on the phone (D-64: nothing personal leaves it): the Bible version, the text
 * size, highlighted verses, saved verses, recent chapters and whether the account was offered. JSON values; a broken one reads as
 * missing.
 */

export type PreferenceKey =
  | 'bible-version'
  | 'bible-position'
  | 'bible-highlights'
  | 'bible-bookmarks'
  | 'bible-recent'
  | 'reading-size'
  | 'account-offered';

export async function loadPreference<T>(
  key: PreferenceKey,
  isValid: (value: unknown) => value is T
): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return isValid(value) ? value : null;
  } catch {
    return null;
  }
}

export function savePreference(
  key: PreferenceKey,
  value: unknown
): Promise<void> {
  return SecureStore.setItemAsync(key, JSON.stringify(value));
}
