import type { GoLiveContext } from "../../editorialTypes";
import { assertPodcastEpisodeMediaValid } from "../assertPodcastEpisodeMediaValid";
import { assertPodcastEpisodeShowValid } from "../assertPodcastEpisodeShowValid";
import { fixPodcastEpisodeFirstLiveAt } from "../fixPodcastEpisodeFirstLiveAt";

/**
 * Everything an episode must satisfy to go live (publish, approve, resume), in the transaction of
 * the transition. The checks come first; `firstLiveAt` is only set once all of them passed.
 */
export async function podcastEpisodeBeforeGoLive(
  context: GoLiveContext,
): Promise<void> {
  await assertPodcastEpisodeShowValid(context);
  await assertPodcastEpisodeMediaValid(context);
  await fixPodcastEpisodeFirstLiveAt(context);
}
