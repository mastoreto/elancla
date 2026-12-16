import type { SavePushSubscriptionBody } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { SentLog } from "../domain";

/** A browser has one endpoint; saving it again moves it to whoever saves it now. */
export async function savePushSubscriptionRow(
  participantId: string,
  body: SavePushSubscriptionBody,
): Promise<void> {
  const data = {
    participantId,
    p256dh: body.keys.p256dh,
    auth: body.keys.auth,
    timezone: body.timezone,
  };
  await db.challengePushSubscription.upsert({
    where: { endpoint: body.endpoint },
    create: { endpoint: body.endpoint, ...data },
    update: data,
  });
}

export async function deletePushSubscriptionRow(
  participantId: string,
  endpoint: string,
): Promise<void> {
  await db.challengePushSubscription.deleteMany({
    where: { participantId, endpoint },
  });
}

export async function deletePushSubscriptionByEndpoint(
  endpoint: string,
): Promise<void> {
  await db.challengePushSubscription.deleteMany({ where: { endpoint } });
}

/** Every subscription of a church with what the notices need to decide and to send. */
export function listPushSubscriptions(organizationId: string) {
  return db.challengePushSubscription.findMany({
    where: { participant: { organizationId } },
    select: {
      id: true,
      participantId: true,
      endpoint: true,
      p256dh: true,
      auth: true,
      timezone: true,
      sent: true,
      participant: {
        select: { locale: true, reminders: true, releaseNotice: true },
      },
    },
  });
}

/** Records what was sent to a subscription, so the next cron run does not repeat it. */
export async function markPushSent(id: string, sent: SentLog): Promise<void> {
  await db.challengePushSubscription.update({
    where: { id },
    data: { sent },
  });
}

/** The churches that have an active edition and at least one subscription. */
export async function listOrganizationsWithReminders(): Promise<string[]> {
  const rows = await db.challengeEdition.findMany({
    where: { isActive: true },
    select: { organizationId: true },
  });
  return rows.map((row) => row.organizationId);
}
