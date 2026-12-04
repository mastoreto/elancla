import { z } from "zod";
import { BLOG_SLUG_PATTERN } from "../blog";
import { mediaFileDto } from "../media";
import {
  PODCAST_SHOW_DESCRIPTION_MAX_LENGTH,
  PODCAST_SHOW_HOSTS_MAX_COUNT,
  PODCAST_SHOW_NAME_MAX_LENGTH,
  PODCAST_SHOW_ORDER_MAX_VALUE,
  PODCAST_SHOW_SLUG_MAX_LENGTH,
} from "./podcastConstants";

const podcastShowTranslationDto = z.strictObject({
  name: z.string().trim().min(1).max(PODCAST_SHOW_NAME_MAX_LENGTH),
  slug: z
    .string()
    .min(1)
    .max(PODCAST_SHOW_SLUG_MAX_LENGTH)
    .regex(BLOG_SLUG_PATTERN),
  description: z
    .string()
    .trim()
    .max(PODCAST_SHOW_DESCRIPTION_MAX_LENGTH)
    .nullable(),
});

/**
 * A show as the CRM edits it. `episodeCount` counts its episodes (a show with episodes cannot be
 * deleted: 409 `show_in_use`). Hosts are person profiles with the `podcast-host` role.
 */
export const podcastShowDto = z.strictObject({
  id: z.uuid(),
  version: z.number().int(),
  order: z.number().int(),
  cover: mediaFileDto.nullable(),
  hosts: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
  episodeCount: z.number().int().min(0),
  translations: z.record(z.string(), podcastShowTranslationDto),
});
export type PodcastShowDto = z.infer<typeof podcastShowDto>;

export const podcastShowListDto = z.strictObject({
  items: z.array(podcastShowDto),
});
export type PodcastShowListDto = z.infer<typeof podcastShowListDto>;

/**
 * Create body. `translations` needs at least one language (the API checks the default one) and
 * `hostIds` must be profiles with the `PODCAST_HOST` role (400 `invalid_host`).
 */
export const upsertPodcastShowBody = z.strictObject({
  coverMediaId: z.uuid().nullable().default(null),
  order: z.number().int().min(0).max(PODCAST_SHOW_ORDER_MAX_VALUE).default(0),
  hostIds: z
    .array(z.uuid())
    .max(PODCAST_SHOW_HOSTS_MAX_COUNT)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "A host can only be listed once",
    })
    .default([]),
  translations: z
    .record(z.string(), podcastShowTranslationDto)
    .refine((translations) => Object.keys(translations).length > 0, {
      message: "At least one language is required",
    }),
});
export type UpsertPodcastShowBody = z.infer<typeof upsertPodcastShowBody>;

/** PATCH body: the same fields plus the `version` read, for the optimistic lock (409 `stale_version`). */
export const updatePodcastShowBody = upsertPodcastShowBody.extend({
  version: z.number().int().min(1),
});
export type UpdatePodcastShowBody = z.infer<typeof updatePodcastShowBody>;
