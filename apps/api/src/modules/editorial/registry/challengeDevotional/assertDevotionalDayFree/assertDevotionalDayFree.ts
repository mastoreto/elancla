import type { ChallengeDevotionalSnapshot } from "@ancla/contracts";
import type { GoLiveContext } from "../../editorialTypes";
import { DevotionalDayTakenError } from "../errors";

/** The day of the devotional going live is not taken by another published one of its edition. */
export async function assertDevotionalDayFree({
  tx,
  organizationId,
  entityId,
  snapshot,
}: GoLiveContext): Promise<void> {
  const { day } = snapshot as unknown as ChallengeDevotionalSnapshot;
  const devotional = await tx.challengeDevotional.findFirst({
    where: { id: entityId, organizationId },
    select: { editionId: true },
  });
  if (!devotional) return;
  const siblings = await tx.challengeDevotional.findMany({
    where: {
      organizationId,
      editionId: devotional.editionId,
      id: { not: entityId },
    },
    select: { id: true },
  });
  if (siblings.length === 0) return;
  const live = await tx.contentRevision.findMany({
    where: {
      organizationId,
      contentType: "CHALLENGE_DEVOTIONAL",
      state: "PUBLISHED",
      entityId: { in: siblings.map((sibling) => sibling.id) },
    },
    select: { snapshot: true },
  });
  const taken = live.some(
    (revision) =>
      (revision.snapshot as unknown as ChallengeDevotionalSnapshot).day === day,
  );
  if (taken) throw new DevotionalDayTakenError(day);
}
