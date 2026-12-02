import type { PodcastEpisodeSnapshot } from "@ancla/contracts";
import type { GoLiveContext } from "../../editorialTypes";
import { assertMediaValid } from "../../media";

/** The own cover must be a finished content image of the organization (400 `invalid_media`). */
export async function assertPodcastEpisodeMediaValid(
  context: GoLiveContext,
): Promise<void> {
  const { coverMediaId } =
    context.snapshot as unknown as PodcastEpisodeSnapshot;
  await assertMediaValid(
    context,
    coverMediaId ? [coverMediaId] : [],
    "The cover must be a finished content image of the organization",
  );
}
