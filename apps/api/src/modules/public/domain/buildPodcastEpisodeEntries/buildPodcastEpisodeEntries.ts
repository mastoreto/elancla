import type { PodcastEpisodeSnapshot } from "@ancla/contracts";

/** What the editorial module hands over for a published revision. */
export interface LivePodcastEpisodeRevision {
  entityId: string;
  snapshot: Record<string, unknown>;
}

/** What a platform link says, as far as the public side reads it. */
export interface PodcastLinkData {
  platform: "YOUTUBE" | "SPOTIFY" | "APPLE_PODCASTS";
  externalId: string;
  url: string;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
}

/** A published episode with its show and its platform links. */
export interface PodcastEpisodeEntry {
  episodeId: string;
  showId: string;
  snapshot: PodcastEpisodeSnapshot;
  links: readonly PodcastLinkData[];
}

/**
 * The published revisions as entries. An episode whose row is gone (it has no show) cannot be
 * shown, so it is left out.
 */
export function buildPodcastEpisodeEntries(
  revisions: readonly LivePodcastEpisodeRevision[],
  showByEpisode: ReadonlyMap<string, string>,
  linksByEpisode: ReadonlyMap<string, readonly PodcastLinkData[]>,
): PodcastEpisodeEntry[] {
  return revisions.flatMap((revision): PodcastEpisodeEntry[] => {
    const showId = showByEpisode.get(revision.entityId);
    if (showId === undefined) return [];
    return [
      {
        episodeId: revision.entityId,
        showId,
        snapshot: revision.snapshot as unknown as PodcastEpisodeSnapshot,
        links: linksByEpisode.get(revision.entityId) ?? [],
      },
    ];
  });
}
