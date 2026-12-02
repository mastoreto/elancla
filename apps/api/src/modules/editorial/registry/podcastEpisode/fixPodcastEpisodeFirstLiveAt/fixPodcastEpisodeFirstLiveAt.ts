import type { GoLiveContext } from "../../editorialTypes";

/**
 * The value `PodcastEpisode.firstLiveAt` must take, or `null` to leave it: the first time the
 * episode goes live it is `now`, and from then on it never moves (the seed may have set it earlier).
 */
export function nextPodcastEpisodeFirstLiveAt(
  current: Date | null,
  now: Date,
): Date | null {
  return current === null ? now : null;
}

export async function fixPodcastEpisodeFirstLiveAt({
  tx,
  organizationId,
  entityId,
  now,
}: GoLiveContext): Promise<void> {
  const episode = await tx.podcastEpisode.findFirst({
    where: { id: entityId, organizationId },
    select: { firstLiveAt: true },
  });
  if (!episode) return;
  const next = nextPodcastEpisodeFirstLiveAt(episode.firstLiveAt, now);
  if (next === null) return;
  await tx.podcastEpisode.update({
    where: { id: entityId },
    data: { firstLiveAt: next },
  });
}
