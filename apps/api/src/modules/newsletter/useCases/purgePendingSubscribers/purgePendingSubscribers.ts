import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceForSystem, writeAudit } from "../../../../core/audit";
import { deletePendingSubscribersBefore } from "../../data";

export const PURGE_PENDING_AFTER_DAYS = 30;
export const PURGE_ACTOR_LABEL = "cron";
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Cron job: a subscriber who never confirmed in 30 days is deleted (nobody consented, so there is
 * nothing to keep). Confirmed and unsubscribed ones stay. Returns how many rows were removed; the
 * trail records the count per organization, never who.
 */
export async function purgePendingSubscribers(
  now: Date = new Date(),
): Promise<number> {
  const cutoff = new Date(
    now.getTime() - PURGE_PENDING_AFTER_DAYS * MILLISECONDS_PER_DAY,
  );
  const results = await deletePendingSubscribersBefore(cutoff);
  for (const { organizationId, purged } of results) {
    if (purged === 0) continue;
    await writeAudit(
      db,
      auditSourceForSystem(organizationId, PURGE_ACTOR_LABEL),
      {
        action: AUDIT_ACTIONS.newsletterSubscriber.deleted,
        metadata: { purged, reason: "never_confirmed" },
      },
    );
  }
  return results.reduce((total, { purged }) => total + purged, 0);
}
