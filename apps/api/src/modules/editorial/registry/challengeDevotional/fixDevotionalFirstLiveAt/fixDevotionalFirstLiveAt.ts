import type { GoLiveContext } from "../../editorialTypes";

/** The first time the devotional goes live is recorded once and never moves. */
export async function fixDevotionalFirstLiveAt({
  tx,
  organizationId,
  entityId,
  now,
}: GoLiveContext): Promise<void> {
  await tx.challengeDevotional.updateMany({
    where: { id: entityId, organizationId, firstLiveAt: null },
    data: { firstLiveAt: now },
  });
}
