import { db } from "@ancla/db";
import { withTransaction } from "../../../core/db";
import { VIDEO_PLATFORM_CONTRACT_IDS } from "../../../core/platforms";

/**
 * Removes the sermons that earlier runs of the suite created from the recorded videos. A live
 * sermon cannot be deleted through the API and its video stays linked, so without this a second
 * run on the same database would find the video "already loaded". Test database only.
 */
export async function resetE2eSermons(organizationId: string): Promise<void> {
  await withTransaction(db, async (tx) => {
    const links = await tx.platformLink.findMany({
      where: {
        organizationId,
        entityType: "SERMON",
        platform: "YOUTUBE",
        externalId: { in: [VIDEO_PLATFORM_CONTRACT_IDS.publicVideoId] },
      },
      select: { entityId: true },
    });
    const sermonIds = links.map(({ entityId }) => entityId);
    if (sermonIds.length === 0) return;
    await tx.contentRevision.deleteMany({
      where: {
        organizationId,
        contentType: "SERMON",
        entityId: { in: sermonIds },
      },
    });
    await tx.platformLink.deleteMany({
      where: {
        organizationId,
        entityType: "SERMON",
        entityId: { in: sermonIds },
      },
    });
    await tx.sermon.deleteMany({
      where: { organizationId, id: { in: sermonIds } },
    });
  });
}
