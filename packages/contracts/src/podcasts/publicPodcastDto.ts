import { z } from "zod";
import { publicLocaleQuery } from "../public/publicSiteSettingsDto";
import { publicSermonCoverDto } from "../sermons";

/*
 * Public podcasts contract (`/public/v1`). Deliberately no ids of any kind (shows, episodes,
 * hosts, media) and no view counts: it is public and versioned. The only id is `videoId`, the one
 * YouTube itself uses. `.strict()` everywhere.
 */

export const publicPodcastQuery = publicLocaleQuery;

/** Own cover (image variants) or, for an episode without one, the thumbnail of the platform. */
export const publicPodcastCoverDto = publicSermonCoverDto;
export type PublicPodcastCoverDto = z.infer<typeof publicPodcastCoverDto>;

export const publicPodcastHostDto = z.strictObject({ name: z.string() });
export type PublicPodcastHostDto = z.infer<typeof publicPodcastHostDto>;

/** A manual link to the episode on a listening platform. */
export const publicPodcastLinkDto = z.strictObject({
  platform: z.enum(["spotify", "apple_podcasts"]),
  url: z.string(),
});
export type PublicPodcastLinkDto = z.infer<typeof publicPodcastLinkDto>;

/** An episode, listed inside its show (it has no page of its own). Newest first. */
export const publicPodcastEpisodeDto = z.strictObject({
  title: z.string(),
  description: z.string().nullable(),
  /** The language this entry is in (the default one when the requested one has no translation). */
  locale: z.string(),
  season: z.number().int().min(1).nullable(),
  number: z.number().int().min(1).nullable(),
  /** `YYYY-MM-DD`. */
  publishedOn: z.string(),
  guests: z.array(z.string()),
  cover: publicPodcastCoverDto.nullable(),
  /** YouTube video id, when the episode has one. */
  videoId: z.string().nullable(),
  durationSeconds: z.number().int().min(0).nullable(),
  links: z.array(publicPodcastLinkDto),
});
export type PublicPodcastEpisodeDto = z.infer<typeof publicPodcastEpisodeDto>;

/** Show as listed in the index: only shows with at least one live episode. */
export const publicPodcastShowSummaryDto = z.strictObject({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  /** The language this entry is in (the default one when the requested one has no translation). */
  locale: z.string(),
  cover: publicPodcastCoverDto.nullable(),
  hosts: z.array(publicPodcastHostDto),
  episodeCount: z.number().int().min(1),
});
export type PublicPodcastShowSummaryDto = z.infer<
  typeof publicPodcastShowSummaryDto
>;

/** `GET podcasts`: every show in the order set in the CRM. */
export const publicPodcastIndexDto = z.strictObject({
  locale: z.string(),
  shows: z.array(publicPodcastShowSummaryDto),
});
export type PublicPodcastIndexDto = z.infer<typeof publicPodcastIndexDto>;

/** `GET podcasts/:slug`: the show with its live episodes, newest first. */
export const publicPodcastShowDto = z.strictObject({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  /** The language actually served (the default one when the requested one has no translation). */
  locale: z.string(),
  cover: publicPodcastCoverDto.nullable(),
  hosts: z.array(publicPodcastHostDto),
  episodes: z.array(publicPodcastEpisodeDto),
  /** Slug of the show in every language it has, for `hreflang`. */
  alternates: z.record(z.string(), z.string()),
});
export type PublicPodcastShowDto = z.infer<typeof publicPodcastShowDto>;
