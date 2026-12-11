import * as SecureStore from 'expo-secure-store';

export interface ReminderPrefs {
  enabled: boolean;
  /** 0-23, the device's clock. */
  hour: number;
}

const PREFS_KEY = 'reminder-prefs';

function isPrefs(value: unknown): value is ReminderPrefs {
  if (typeof value !== 'object' || value === null) return false;
  const { enabled, hour } = value as Record<string, unknown>;
  return (
    typeof enabled === 'boolean' &&
    typeof hour === 'number' &&
    Number.isInteger(hour) &&
    hour >= 0 &&
    hour <= 23
  );
}

/** The saved reminder choice, or `null` when the person never set one (D-64: it lives on the device). */
export async function loadReminderPrefs(): Promise<ReminderPrefs | null> {
  const raw = await SecureStore.getItemAsync(PREFS_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPrefs(parsed) ? parsed : null;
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
