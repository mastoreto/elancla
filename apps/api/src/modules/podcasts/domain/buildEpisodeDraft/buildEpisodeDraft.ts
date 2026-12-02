import {
  PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH,
  PODCAST_EPISODE_TITLE_MAX_LENGTH,
  type PodcastEpisodeSnapshot,
  podcastEpisodeSnapshot,
} from "@ancla/contracts";
import type { VideoInfo } from "../../../../core/platforms";
import { urlDate } from "../../../blog";
import { truncateText } from "../../../sermons";

export interface EpisodeDraftInput {
  video: VideoInfo;
  /** The organization's default language: the only one the first draft is written in. */
  locale: string;
  /** IANA zone: `publishedOn` is the day the video went up in the church's own time. */
  timezone: string;
}

/**
 * The first draft of an episode created from a video: title and description in the default
 * language and `publishedOn` from the video date. Season, number and guests are left for the
 * editor; what the platform says (cover, duration, views) lives in `PlatformLink`.
 */
export function buildEpisodeDraft({
  video,
  locale,
  timezone,
}: EpisodeDraftInput): PodcastEpisodeSnapshot {
  const description = truncateText(
    video.description,
    PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH,
  );
  return podcastEpisodeSnapshot.parse({
    translations: {
      [locale]: {
        title: truncateText(video.title, PODCAST_EPISODE_TITLE_MAX_LENGTH),
        ...(description === "" ? {} : { description }),
      },
    },
    publishedOn: urlDate(new Date(video.publishedAt), timezone),
  });
}
