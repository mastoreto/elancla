import type {
  PublicPodcastEpisodeDto,
  PublicPodcastLinkDto,
} from "@ancla/contracts";
import type { PodcastLinkData } from "../../domain";
import type { PublicPodcastContext, ServedPodcastEpisode } from "../../types";
import { toPublicSermonCover } from "../toPublicSermonCover";

const MANUAL_PLATFORM_NAMES = {
  SPOTIFY: "spotify",
  APPLE_PODCASTS: "apple_podcasts",
} as const;

/** Spotify first, then Apple Podcasts: the same order whatever the order they were saved in. */
function manualLinksOf(
  links: readonly PodcastLinkData[],
): PublicPodcastLinkDto[] {
  return (["SPOTIFY", "APPLE_PODCASTS"] as const).flatMap((platform) => {
    const link = links.find((candidate) => candidate.platform === platform);
    return link
      ? [{ platform: MANUAL_PLATFORM_NAMES[platform], url: link.url }]
      : [];
  });
}

/** Explicit field list: no id (episode, show, media) leaves through the public API. */
export function toPublicPodcastEpisodeDto(
  { snapshot, translation, locale, links }: ServedPodcastEpisode,
  ctx: PublicPodcastContext,
): PublicPodcastEpisodeDto {
  const youtube = links.find(({ platform }) => platform === "YOUTUBE");
  return {
    title: translation.title,
    description: translation.description ?? null,
    locale,
    season: snapshot.season ?? null,
    number: snapshot.number ?? null,
    publishedOn: snapshot.publishedOn,
    guests: snapshot.guests,
    cover: toPublicSermonCover({
      ownImages: snapshot.coverMediaId
        ? ctx.covers.get(snapshot.coverMediaId)
        : undefined,
      thumbnailUrl: youtube?.thumbnailUrl ?? null,
    }),
    videoId: youtube?.externalId ?? null,
    durationSeconds: youtube?.durationSeconds ?? null,
    links: manualLinksOf(links),
  };
}
