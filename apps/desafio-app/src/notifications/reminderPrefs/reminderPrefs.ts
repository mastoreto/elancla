import * as SecureStore from 'expo-secure-store';
import { parseReminderPrefs, type ReminderPrefs } from '../parseReminderPrefs';

const PREFS_KEY = 'reminder-prefs';

/** The saved choices, or `null` when the person never set any (D-64: they live on the device). */
export async function loadReminderPrefs(): Promise<ReminderPrefs | null> {
  const raw = await SecureStore.getItemAsync(PREFS_KEY);
  if (!raw) return null;
  try {
    return parseReminderPrefs(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveReminderPrefs(prefs: ReminderPrefs): Promise<void> {
  return SecureStore.setItemAsync(PREFS_KEY, JSON.stringify(prefs));
}

export function clearReminderPrefs(): Promise<void> {
  return SecureStore.deleteItemAsync(PREFS_KEY);
}
