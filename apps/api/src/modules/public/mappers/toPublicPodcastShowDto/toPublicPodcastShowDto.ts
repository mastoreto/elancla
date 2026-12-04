import type {
  PublicPodcastHostDto,
  PublicPodcastShowDto,
  PublicPodcastShowSummaryDto,
} from "@ancla/contracts";
import type { PublicPodcastContext, ServedPodcastShow } from "../../types";
import { webpVariantsOf } from "../toPublicBlogImages";
import { toPublicPodcastEpisodeDto } from "../toPublicPodcastEpisodeDto";
import { toPublicImageCover } from "../toPublicSermonCover";

function hostsOf({ row }: ServedPodcastShow): PublicPodcastHostDto[] {
  return row.hosts
    .map(({ personProfile }) => ({ name: personProfile.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Explicit field list: no id (show, host, media) leaves through the public API. */
export function toPublicPodcastShowSummaryDto(
  show: ServedPodcastShow,
  ctx: PublicPodcastContext,
): PublicPodcastShowSummaryDto {
  return {
    slug: show.translation.slug,
    name: show.translation.name,
    description: show.translation.description,
    locale: show.locale,
    cover: toPublicImageCover(
      webpVariantsOf(show.row.coverMedia, ctx.publicBaseUrl),
    ),
    hosts: hostsOf(show),
    episodeCount: show.episodes.length,
  };
}

export function toPublicPodcastShowDto(
  show: ServedPodcastShow,
  ctx: PublicPodcastContext,
): PublicPodcastShowDto {
  const { episodeCount: _count, ...summary } = toPublicPodcastShowSummaryDto(
    show,
    ctx,
  );
  return {
    ...summary,
    episodes: show.episodes.map((episode) =>
      toPublicPodcastEpisodeDto(episode, ctx),
    ),
    alternates: Object.fromEntries(
      show.row.translations.map(({ locale, slug }) => [locale, slug]),
    ),
  };
}
