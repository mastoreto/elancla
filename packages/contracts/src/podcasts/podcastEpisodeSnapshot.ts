import { z } from "zod";
import { calendarDate } from "../calendar";
import {
  PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH,
  PODCAST_EPISODE_GUEST_MAX_LENGTH,
  PODCAST_EPISODE_GUESTS_MAX_COUNT,
  PODCAST_EPISODE_NUMBER_MAX,
  PODCAST_EPISODE_SEASON_MAX,
  PODCAST_EPISODE_TITLE_MAX_LENGTH,
} from "./podcastConstants";

const LOCALE_PATTERN = /^[a-z]{2}(-[A-Z]{2})?$/;

/**
 * One language of an episode. Strict: unknown keys are a client bug, not something to store.
 * There is no slug: an episode has no page of its own, the show lists it.
 */
export const podcastEpisodeTranslation = z.strictObject({
  title: z.string().trim().min(1).max(PODCAST_EPISODE_TITLE_MAX_LENGTH),
  description: z
    .string()
    .trim()
    .max(PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH)
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
});
export type PodcastEpisodeTranslation = z.infer<
  typeof podcastEpisodeTranslation
>;

/**
 * What a revision of an episode holds. What a platform says (cover, duration, views) is not here:
 * it lives in `PlatformLink`. That the default language is present and that the cover belongs to
 * the organization is checked by the API (a schema cannot know it).
 */
export const podcastEpisodeSnapshot = z.strictObject({
  translations: z
    .record(z.string().regex(LOCALE_PATTERN), podcastEpisodeTranslation)
    .refine((translations) => Object.keys(translations).length > 0, {
      message: "At least one language is required",
    }),
  season: z.number().int().min(1).max(PODCAST_EPISODE_SEASON_MAX).optional(),
  number: z.number().int().min(1).max(PODCAST_EPISODE_NUMBER_MAX).optional(),
  /** Day it was published (`YYYY-MM-DD`). */
  publishedOn: calendarDate,
  guests: z
    .array(z.string().trim().min(1).max(PODCAST_EPISODE_GUEST_MAX_LENGTH))
    .max(PODCAST_EPISODE_GUESTS_MAX_COUNT)
    .default([]),
  /** Own cover (a `contentImage`); it replaces the thumbnail of the platform. */
  coverMediaId: z.uuid().optional(),
});
export type PodcastEpisodeSnapshot = z.infer<typeof podcastEpisodeSnapshot>;
