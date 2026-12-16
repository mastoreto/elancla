import * as Notifications from 'expo-notifications';
import { planReleaseNotices } from '../../utils/planReleaseNotices';
import { planReminders } from '../../utils/planReminders';
import type { ReminderPrefs } from '../parseReminderPrefs';

/*
 * Local reminders (D-64): scheduled on the device with expo-notifications, no server, no Firebase.
 * Every sync cancels what was scheduled and plans again, so it is safe to call whenever the
 * edition, the progress or the hour changes.
 */

const CHANNEL_ID = 'daily-reminder';

export interface ReminderTexts {
  title: string;
  /** One body per reminder position, so the ones of a day do not read the same. */
  bodies: readonly string[];
  releaseTitle: string;
  releaseBody: string;
  channelName: string;
}

export interface SyncInput {
  prefs: ReminderPrefs;
  /** The edition's period, `YYYY-MM-DD`; `null` when there is no active edition. */
  period: { startsOn: string; endsOn: string } | null;
  /** When each day of the edition is released, for the "devotional is out" notice. */
  publishAts: readonly string[];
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
  const slots = prefs.reminders.filter((reminder) => reminder.enabled);
  if ((slots.length === 0 && !prefs.releaseNotice) || !period) return 0;
  if (!(await hasNotificationPermission())) return 0;
  const now = input.now ?? new Date();
  const reminders = planReminders({
    now,
    reminders: slots,
    startsOn: period.startsOn,
    endsOn: period.endsOn,
    readToday: input.readToday,
  });
  const releases = prefs.releaseNotice
    ? planReleaseNotices({ now, publishAts: input.publishAts })
    : [];
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: input.texts.channelName,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  const { bodies } = input.texts;
  await Promise.all([
    ...reminders.map(({ date, position }) =>
      schedule(date, input.texts.title, bodies[position % bodies.length] ?? '')
    ),
    ...releases.map((date) =>
      schedule(date, input.texts.releaseTitle, input.texts.releaseBody)
    ),
  ]);
  return reminders.length + releases.length;
}

function schedule(date: Date, title: string, body: string): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL_ID,
    },
  });
}
