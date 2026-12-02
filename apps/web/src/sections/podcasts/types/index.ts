import type { PublicPodcastLink } from '@ancla/content';

/** Where an episode can be played: YouTube (from its video) or a manual link. */
export type PodcastPlatform = 'youtube' | PublicPodcastLink['platform'];

export interface EpisodeLinkView {
  platform: PodcastPlatform;
  url: string;
}

/** Image of a cover or thumbnail, ready for an `<img>`. */
export interface CoverSources {
  src: string;
  /** Width variants; `null` for a single remote thumbnail. */
  srcset: string | null;
  /** Own artwork (`image`) or the thumbnail a platform keeps (`thumbnail`). */
  kind: 'image' | 'thumbnail';
}

/** An episode with everything already formatted and localized for its card. */
export interface EpisodeView {
  title: string;
  description: string | null;
  dateLabel: string;
  durationLabel: string | null;
  season: number | null;
  /** Number inside its season; the episode is anchored by it. */
  number: number | null;
  /** `t<season>e<number>` fragment of the episode, `null` when it has no number. */
  anchor: string | null;
  guests: string[];
  poster: CoverSources | null;
  videoId: string | null;
  /** YouTube first, then the manual links; https only. */
  links: EpisodeLinkView[];
}

export interface SeasonGroup {
  /** `null` groups the episodes that belong to no season. */
  season: number | null;
  episodes: EpisodeView[];
}
