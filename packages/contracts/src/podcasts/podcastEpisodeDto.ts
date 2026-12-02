import { z } from "zod";
import { revisionSummaryDto } from "../editorial";
import { PLATFORM_INPUT_MAX_LENGTH, platformLinkDto } from "../platforms";

/**
 * `POST /content/podcasts/episodes`: the show and, optionally, a pasted YouTube video (URL or id).
 * Without `video` the episode has no YouTube and only manual links. A bad, private, missing or
 * already linked video creates nothing.
 */
export const createEpisodeBody = z.strictObject({
  showId: z.uuid(),
  video: z.string().trim().min(1).max(PLATFORM_INPUT_MAX_LENGTH).optional(),
});
export type CreateEpisodeBody = z.infer<typeof createEpisodeBody>;

export const createEpisodeResponse = z.strictObject({ id: z.uuid() });
export type CreateEpisodeResponse = z.infer<typeof createEpisodeResponse>;

/** Platforms whose link is typed by hand (only YouTube has an adapter). */
export const MANUAL_EPISODE_PLATFORMS = ["spotify", "apple_podcasts"] as const;
export const manualEpisodePlatform = z.enum(MANUAL_EPISODE_PLATFORMS);
export type ManualEpisodePlatform = z.infer<typeof manualEpisodePlatform>;

/** Hosts a manual link may point to, per platform. The link must be https. */
export const MANUAL_EPISODE_LINK_HOSTS: Record<
  ManualEpisodePlatform,
  readonly string[]
> = {
  spotify: ["open.spotify.com"],
  apple_podcasts: ["podcasts.apple.com"],
};

function isLinkOfPlatform(link: {
  platform: ManualEpisodePlatform;
  url: string;
}): boolean {
  const url = URL.parse(link.url);
  if (!url || url.protocol !== "https:") return false;
  return MANUAL_EPISODE_LINK_HOSTS[link.platform].includes(url.hostname);
}

/**
 * `PUT /content/podcasts/episodes/:id/links`: the manual links of the episode, replacing the
 * previous ones (an empty list removes them). At most one per platform; the host must be the
 * platform's own (400 otherwise). The YouTube link is not edited here.
 */
export const episodeLinksBody = z.strictObject({
  links: z
    .array(
      z
        .strictObject({
          platform: manualEpisodePlatform,
          url: z.string().trim().min(1).max(PLATFORM_INPUT_MAX_LENGTH),
        })
        .refine(isLinkOfPlatform, {
          message: "The link must be an https URL of the platform",
          path: ["url"],
        }),
    )
    .max(MANUAL_EPISODE_PLATFORMS.length)
    .refine(
      (links) =>
        new Set(links.map((link) => link.platform)).size === links.length,
      { message: "A platform can only be listed once" },
    ),
});
export type EpisodeLinksBody = z.infer<typeof episodeLinksBody>;

/**
 * Row of the CRM episodes table. `title`, `season`, `number` and `publishedOn` come from the
 * working revision (else the live one) and are null before the first draft. `links` carries every
 * platform (YouTube included), with the views, which are only for the CRM.
 */
export const podcastEpisodeListItemDto = z.strictObject({
  id: z.uuid(),
  show: z.strictObject({ id: z.uuid(), name: z.string() }),
  /** Title in the organization's default language. */
  title: z.string().nullable(),
  season: z.number().int().nullable(),
  number: z.number().int().nullable(),
  publishedOn: z.string().nullable(),
  live: revisionSummaryDto.nullable(),
  working: revisionSummaryDto.nullable(),
  links: z.array(platformLinkDto),
});
export type PodcastEpisodeListItemDto = z.infer<
  typeof podcastEpisodeListItemDto
>;

export const podcastEpisodeListDto = z.strictObject({
  items: z.array(podcastEpisodeListItemDto),
});
export type PodcastEpisodeListDto = z.infer<typeof podcastEpisodeListDto>;
