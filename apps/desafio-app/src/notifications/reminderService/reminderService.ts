import * as Notifications from 'expo-notifications';
import { planReminders } from '../../utils/planReminders';
import type { ReminderPrefs } from '../reminderPrefs';

/*
 * Local reminders (D-64): scheduled on the device with expo-notifications, no server, no Firebase.
 * Every sync cancels what was scheduled and plans again, so it is safe to call whenever the
 * edition, the progress or the hour changes.
 */

const CHANNEL_ID = 'daily-reminder';

export interface ReminderTexts {
  title: string;
  body: string;
  channelName: string;
}

export interface SyncInput {
  prefs: ReminderPrefs | null;
  /** The edition's period, `YYYY-MM-DD`; `null` when there is no active edition. */
  period: { startsOn: string; endsOn: string } | null;
  readToday: boolean;
  texts: ReminderTexts;
  now?: Date;
}

/** Shows a reminder that arrives while the app is open. */
export function configureNotificationDisplay(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function hasNotificationPermission(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

/** Asks for the Android 13+ notification permission when it is not granted yet. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (await hasNotificationPermission()) return true;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

export function cancelReminders(): Promise<void> {
  return Notifications.cancelAllScheduledNotificationsAsync();
}

/** Plans the reminders again; returns how many were scheduled. */
export async function syncReminders(input: SyncInput): Promise<number> {
  await cancelReminders();
  const { prefs, period } = input;
  if (!prefs?.enabled || !period) return 0;
  if (!(await hasNotificationPermission())) return 0;
  const moments = planReminders({
    now: input.now ?? new Date(),
    hour: prefs.hour,
    startsOn: period.startsOn,
    endsOn: period.endsOn,
    readToday: input.readToday,
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: input.texts.channelName,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Promise.all(
    moments.map((date) =>
      Notifications.scheduleNotificationAsync({
        content: { title: input.texts.title, body: input.texts.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: CHANNEL_ID,
        },
      })
    )
  );
  return moments.length;
}
