import type { GoLiveContext } from "../../editorialTypes";
import { assertAnnouncementMediaValid } from "../assertAnnouncementMediaValid";
import { fixAnnouncementFirstLiveAt } from "../fixAnnouncementFirstLiveAt";

/**
 * Everything an announcement must satisfy to go live (publish, approve, resume), in the
 * transaction of the transition. An announcement whose period already ended may go live: it is
 * simply not served. The checks come first; `firstLiveAt` is only set once they passed.
 */
export async function announcementBeforeGoLive(
  context: GoLiveContext,
): Promise<void> {
  await assertAnnouncementMediaValid(context);
  await fixAnnouncementFirstLiveAt(context);
}
