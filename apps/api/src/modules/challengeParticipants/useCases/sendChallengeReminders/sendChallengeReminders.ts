import { parseChallengeReminders } from "@ancla/contracts";
import { getApiEnv } from "../../../../core/env";
import { findChurchIdentity } from "../../../public";
import {
  deletePushSubscriptionByEndpoint,
  listOrganizationsWithReminders,
  listProgressRows,
  listPushSubscriptions,
  markPushSent,
} from "../../data";
import {
  dueReminders,
  isReleaseNoticeDue,
  parseSentLog,
  RELEASE_SENT_KEY,
  type SentLog,
} from "../../domain";
import { loadEditionDays } from "../loadEditionDays";
import { releaseNoticeText, reminderText } from "./reminderText";

/** Sends one Web Push; `gone` when the browser dropped the subscription (404/410). */
export type PushSender = (
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string,
) => Promise<"sent" | "gone">;

const GONE_STATUSES = new Set([404, 410]);

async function webPushSender(): Promise<PushSender | null> {
  const env = getApiEnv();
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT)
    return null;
  const webPush = await import("web-push");
  webPush.setVapidDetails(
    env.VAPID_SUBJECT,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY,
  );
  return async (subscription, payload) => {
    try {
      await webPush.sendNotification(subscription, payload);
      return "sent";
    } catch (error: unknown) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status !== undefined && GONE_STATUSES.has(status)) return "gone";
      throw error;
    }
  };
}

export interface ReminderRun {
  sent: number;
  removed: number;
  failed: number;
}

/**
 * Cron job every five minutes (D-64): rings each person's reminders whose time has come (minutes
 * included, in the time zone of their browser) when they have not read today's devotional yet,
 * and announces "today's devotional is out" to whoever asked for it. Subscriptions the browser
 * dropped are deleted. ponytail: sequential sends; fine for a church, batch with a pool if it
 * ever reaches thousands per run.
 */
export async function sendChallengeReminders(input: {
  now: Date;
  sender?: PushSender;
}): Promise<ReminderRun> {
  const run: ReminderRun = { sent: 0, removed: 0, failed: 0 };
  const sender = input.sender ?? (await webPushSender());
  if (!sender) return run;
  for (const organizationId of await listOrganizationsWithReminders()) {
    await remindChurch(organizationId, input.now, sender, run);
  }
  return run;
}

type Subscription = Awaited<ReturnType<typeof listPushSubscriptions>>[number];

interface Notice {
  payload: string;
  /** What to write in the sent log once it went out. */
  record: (sent: SentLog) => void;
}

interface Today {
  devotionalId: string;
  day: number;
  releaseAt: Date;
}

async function remindChurch(
  organizationId: string,
  now: Date,
  sender: PushSender,
  run: ReminderRun,
): Promise<void> {
  const { edition, days } = await loadEditionDays(organizationId, now);
  const today = days.filter((day) => day.visible).at(-1);
  if (!edition || !today) return;
  const church = await findChurchIdentity(organizationId);
  for (const subscription of await listPushSubscriptions(organizationId)) {
    const notices = await dueNotices(
      subscription,
      today,
      church?.name ?? "",
      now,
    );
    if (notices.length > 0) {
      await deliver(subscription, notices, sender, run);
    }
  }
}

/** What this subscription should be told right now: the reminders and the release notice. */
async function dueNotices(
  subscription: Subscription,
  today: Today,
  churchName: string,
  now: Date,
): Promise<Notice[]> {
  const { participant } = subscription;
  const sent = parseSentLog(subscription.sent);
  const locale = participant.locale;
  const notices: Notice[] = [];
  const reminders = dueReminders({
    reminders: parseChallengeReminders(participant.reminders),
    timezone: subscription.timezone,
    sent,
    now,
  });
  if (
    reminders.length > 0 &&
    !(await hasReadDay(subscription.participantId, today))
  ) {
    for (const { reminder, position, date } of reminders) {
      notices.push({
        payload: JSON.stringify(
          reminderText({ locale, day: today.day, position }, churchName),
        ),
        record: (log) => {
          log[reminder.id] = date;
        },
      });
    }
  }
  const releaseDue =
    participant.releaseNotice &&
    isReleaseNoticeDue({
      releaseAt: today.releaseAt,
      devotionalId: today.devotionalId,
      sent,
      now,
    });
  if (releaseDue) {
    notices.push({
      payload: JSON.stringify(
        releaseNoticeText({ locale, day: today.day }, churchName),
      ),
      record: (log) => {
        log[RELEASE_SENT_KEY] = today.devotionalId;
      },
    });
  }
  return notices;
}

async function hasReadDay(
  participantId: string,
  today: Today,
): Promise<boolean> {
  const read = await listProgressRows(participantId);
  return read.some((row) => row.devotionalId === today.devotionalId);
}

async function deliver(
  subscription: Subscription,
  notices: readonly Notice[],
  sender: PushSender,
  run: ReminderRun,
): Promise<void> {
  const sent = parseSentLog(subscription.sent);
  let delivered = 0;
  for (const notice of notices) {
    try {
      const outcome = await sender(
        { endpoint: subscription.endpoint, keys: subscription },
        notice.payload,
      );
      if (outcome === "gone") {
        await deletePushSubscriptionByEndpoint(subscription.endpoint);
        run.removed++;
        return;
      }
      notice.record(sent);
      delivered++;
      run.sent++;
    } catch {
      run.failed++;
    }
  }
  if (delivered > 0) await markPushSent(subscription.id, sent);
}
