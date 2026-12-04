import type { PublicPodcastIndexDto } from "@ancla/contracts";
import type { PublicPodcastContext, ServedPodcastShow } from "../../types";
import { toPublicPodcastShowSummaryDto } from "../toPublicPodcastShowDto";

export function toPublicPodcastIndexDto(
  shows: readonly ServedPodcastShow[],
  ctx: PublicPodcastContext,
): PublicPodcastIndexDto {
  return {
    locale: ctx.locale,
    shows: shows.map((show) => toPublicPodcastShowSummaryDto(show, ctx)),
  };
}
