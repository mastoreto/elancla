import { z } from "zod";
import { BLOG_SLUG_PATTERN, blogRichTextDocSchema } from "../blog";
import { sermonPassage } from "../sermons";
import {
  CHALLENGE_COVER_ALT_MAX_LENGTH,
  DEVOTIONAL_DAY_MAX,
  DEVOTIONAL_EXCERPT_MAX_LENGTH,
  DEVOTIONAL_READING_MINUTES_MAX,
  DEVOTIONAL_SEO_DESCRIPTION_MAX_LENGTH,
  DEVOTIONAL_SLUG_MAX_LENGTH,
  DEVOTIONAL_TITLE_MAX_LENGTH,
} from "./challengeConstants";
import { devotionalQuiz } from "./devotionalQuiz";

const LOCALE_PATTERN = /^[a-z]{2}(-[A-Z]{2})?$/;

export const devotionalSlug = z
  .string()
  .min(1)
  .max(DEVOTIONAL_SLUG_MAX_LENGTH)
  .regex(BLOG_SLUG_PATTERN);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? undefined : value))
    .optional();

/** One language of a devotional. Spanish is the default; the others are optional (D-61). */
export const challengeDevotionalTranslation = z.strictObject({
  title: z.string().trim().min(1).max(DEVOTIONAL_TITLE_MAX_LENGTH),
  slug: devotionalSlug,
  excerpt: optionalText(DEVOTIONAL_EXCERPT_MAX_LENGTH),
  body: blogRichTextDocSchema,
  seoDescription: optionalText(DEVOTIONAL_SEO_DESCRIPTION_MAX_LENGTH),
  /** Optional questions at the end of the reading (D-62), translated with the devotional. */
  quiz: devotionalQuiz.optional(),
});
export type ChallengeDevotionalTranslation = z.infer<
  typeof challengeDevotionalTranslation
>;

const translations = <T extends z.ZodTypeAny>(translation: T) =>
  z
    .record(z.string().regex(LOCALE_PATTERN), translation)
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one language is required",
    });

const cover = z.strictObject({
  /** A `contentImage`. */
  mediaId: z.uuid(),
  alt: z.string().trim().max(CHALLENGE_COVER_ALT_MAX_LENGTH),
});

/**
 * What a revision of a devotional holds (the row only holds identity and its edition). `publishAt`
 * is both the date it shows and when it becomes visible. That the default language is present,
 * that the author has the devotional-author role, that the media belongs to the organization and
 * that the slug and day are free is checked by the API.
 */
export const challengeDevotionalSnapshot = z.strictObject({
  translations: translations(challengeDevotionalTranslation),
  /** Position in the edition (1 = first day). */
  day: z.number().int().min(1).max(DEVOTIONAL_DAY_MAX),
  passage: sermonPassage,
  /** A person profile with the devotional-author role. */
  authorProfileId: z.uuid(),
  cover: cover.optional(),
  /** Overrides the reading time computed from the body. */
  readingMinutes: z
    .number()
    .int()
    .min(1)
    .max(DEVOTIONAL_READING_MINUTES_MAX)
    .optional(),
  publishAt: z.iso.datetime({ offset: true }),
});
export type ChallengeDevotionalSnapshot = z.infer<
  typeof challengeDevotionalSnapshot
>;

/** A draft only needs a title; the rest is required when it leaves the draft state. */
export const challengeDevotionalDraftSnapshot = challengeDevotionalSnapshot
  .partial()
  .extend({
    translations: translations(
      challengeDevotionalTranslation.partial({
        slug: true,
        body: true,
        quiz: true,
      }),
    ),
  });
export type ChallengeDevotionalDraftSnapshot = z.infer<
  typeof challengeDevotionalDraftSnapshot
>;
