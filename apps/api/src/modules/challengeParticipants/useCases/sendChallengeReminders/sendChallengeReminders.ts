import { getApiEnv } from "../../../../core/env";
import { findChurchIdentity } from "../../../public";
import {
  deletePushSubscriptionByEndpoint,
  listOrganizationsWithReminders,
  listProgressRows,
  listPushSubscriptions,
  markPushSent,
} from "../../data";
import { isReminderDue } from "../../domain";
import { loadEditionDays } from "../loadEditionDays";
import { reminderText } from "./reminderText";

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
 * Hourly job (D-64): reminds whoever picked this hour and has not read today's devotional yet.
 * Subscriptions the browser dropped are deleted. ponytail: sequential sends; fine for a church,
 * batch with a pool if it ever reaches thousands per hour.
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
    if (!isReminderDue({ ...subscription, now })) continue;
    const read = await listProgressRows(subscription.participantId);
    if (read.some((row) => row.devotionalId === today.devotionalId)) continue;
    const payload = JSON.stringify(
      reminderText(
        subscription.participant.locale,
        today.day,
        church?.name ?? "",
      ),
    );
    try {
      const outcome = await sender(
        { endpoint: subscription.endpoint, keys: subscription },
        payload,
      );
      if (outcome === "gone") {
        await deletePushSubscriptionByEndpoint(subscription.endpoint);
        run.removed++;
      } else {
        await markPushSent(subscription.id, now);
        run.sent++;
      }
    } catch {
      run.failed++;
    }
  }
}
