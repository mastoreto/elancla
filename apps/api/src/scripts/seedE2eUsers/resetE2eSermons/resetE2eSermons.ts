import { db } from "@ancla/db";
import { VIDEO_PLATFORM_CONTRACT_IDS } from "../../../core/platforms";

const RETIRED_ID_PREFIX = "e2e";
const RETIRED_ID_SUFFIX_LENGTH = 8;

/**
 * Frees the recorded video for the next run. A live sermon cannot be deleted through the API and
 * revisions are append-only, so the sermon an earlier run built from the video stays, but its
 * link is re-keyed to an id of its own: otherwise the second run on the same database would find
 * the video "already loaded". Test database only.
 */
export async function resetE2eSermons(organizationId: string): Promise<void> {
  const links = await db.platformLink.findMany({
    where: {
      organizationId,
      entityType: "SERMON",
      platform: "YOUTUBE",
      externalId: VIDEO_PLATFORM_CONTRACT_IDS.publicVideoId,
    },
    select: { id: true, entityId: true },
  });
  for (const { id, entityId } of links) {
    await db.platformLink.update({
      where: { id },
      data: {
        externalId: `${RETIRED_ID_PREFIX}${entityId.slice(-RETIRED_ID_SUFFIX_LENGTH)}`,
      },
    });
  }
}
