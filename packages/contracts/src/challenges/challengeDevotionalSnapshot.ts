import { z } from "zod";
import { BLOG_SLUG_PATTERN, blogRichTextDocSchema } from "../blog";
import { sermonPassage } from "../sermons";
import {
  CHALLENGE_COVER_ALT_MAX_LENGTH,
  CHALLENGE_DEVOTIONAL_KINDS,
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
  /** Required for an article; a stand-alone quiz has no body. */
  body: blogRichTextDocSchema.optional(),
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
 * What a revision of a devotional holds (the row only holds identity and its edition). When it
 * becomes visible comes from the edition (`releaseAt`), not from the snapshot. That the default
 * language is present (and has the quiz of a `quiz`), that the author has the devotional-author
 * role, that the media belongs to the organization, that a linked article is of the same edition
 * and that the slug and day are free is checked by the API.
 */
const challengeDevotionalSnapshotShape = z.strictObject({
  /** An `article` is a reading (with an optional quiz); a `quiz` takes a day of its own. */
  kind: z.enum(CHALLENGE_DEVOTIONAL_KINDS).default("article"),
  /** For a `quiz`: the article it is about. */
  linkedDevotionalId: z.uuid().optional(),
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
  /** Legacy: the release date now comes from the edition, so it is no longer read. */
  publishAt: z.iso.datetime({ offset: true }).optional(),
});

export const challengeDevotionalSnapshot =
  challengeDevotionalSnapshotShape.superRefine((snapshot, ctx) => {
    const entries = Object.entries(snapshot.translations);
    if (snapshot.kind === "article") {
      for (const [locale, translation] of entries) {
        if (translation.body) continue;
        ctx.addIssue({
          code: "custom",
          path: ["translations", locale, "body"],
          message: "An article needs a body",
        });
      }
      if (snapshot.linkedDevotionalId) {
        ctx.addIssue({
          code: "custom",
          path: ["linkedDevotionalId"],
          message: "Only a quiz can be linked to an article",
        });
      }
      return;
    }
    if (!entries.some(([, translation]) => translation.quiz)) {
      ctx.addIssue({
        code: "custom",
        path: ["translations"],
        message: "A quiz needs its questions",
      });
    }
  });
export type ChallengeDevotionalSnapshot = z.infer<
  typeof challengeDevotionalSnapshot
>;

/** A draft only needs a title; the rest is required when it leaves the draft state. */
export const challengeDevotionalDraftSnapshot = challengeDevotionalSnapshotShape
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
