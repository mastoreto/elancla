import { db } from "@ancla/db";
import { VIDEO_PLATFORM_CONTRACT_IDS } from "../../../core/platforms";

/**
 * Points the church at the channel the recorded YouTube responses describe (`APP_ENV=test`), so
 * the new-sermon dialog can suggest its uploads. It is idempotent and only writes the channel id.
 */
export async function ensureE2eYoutubeChannel(
  organizationId: string,
): Promise<void> {
  await db.siteSettings.update({
    where: { organizationId },
    data: { youtubeChannelId: VIDEO_PLATFORM_CONTRACT_IDS.offlineChannelId },
  });
}
