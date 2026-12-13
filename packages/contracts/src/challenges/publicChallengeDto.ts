import { z } from "zod";
import {
  publicBlogImageDto,
  publicBlogRichTextDocSchema,
} from "../blog/blogRichText";
import { publicLocaleQuery } from "../public/publicSiteSettingsDto";
import { sermonPassage } from "../sermons";
import { CHALLENGE_DEVOTIONAL_KINDS } from "./challengeConstants";
import { challengeReading, reminderHour } from "./challengeEditionDto";
import { devotionalQuiz } from "./devotionalQuiz";

/*
 * Public contract of the summer challenge site (`/public/v1/:churchSlug/challenge`, D-61). Only a
 * key of the CHALLENGE site reads it (D-60). No ids of any kind; `.strict()` everywhere.
 */

export const publicChallengeQuery = publicLocaleQuery;

/**
 * `?grading=server` is what the clients that grade the quiz on the server send (the site and the
 * app from 0.3.0): the devotional then comes without its quiz, because its answers must not reach
 * the device. The app up to 0.2.2 grades on the device and does not send it (plan 1.14).
 */
export const publicDevotionalQuery = publicLocaleQuery.extend({
  grading: z.enum(["server"]).optional(),
});

const imageSet = z.array(publicBlogImageDto);

export const PUBLIC_DEVOTIONAL_STATES = ["published", "next"] as const;

export const publicDevotionalAuthorDto = z.strictObject({
  name: z.string(),
  initials: z.string(),
  /** Webp variants; `null` when the person has no photo. */
  photo: imageSet.nullable(),
});
export type PublicDevotionalAuthorDto = z.infer<
  typeof publicDevotionalAuthorDto
>;

/**
 * The released devotional paired with this one: for a quiz, the article it is about; for an
 * article, the quiz linked to it. Only a published, already released one shows up.
 */
export const publicLinkedDevotionalDto = z.strictObject({
  kind: z.enum(CHALLENGE_DEVOTIONAL_KINDS),
  day: z.number().int(),
  slug: z.string(),
  title: z.string(),
});
export type PublicLinkedDevotionalDto = z.infer<
  typeof publicLinkedDevotionalDto
>;

/**
 * One devotional of the active edition. `next` is a scheduled one: the site shows its day and
 * date without a link, so `slug` and `readingMinutes` are null.
 */
export const publicDevotionalSummaryDto = z.strictObject({
  day: z.number().int(),
  /** An `article` is a reading; a `quiz` takes a day of its own and has no body. */
  kind: z.enum(CHALLENGE_DEVOTIONAL_KINDS),
  state: z.enum(PUBLIC_DEVOTIONAL_STATES),
  slug: z.string().nullable(),
  title: z.string(),
  excerpt: z.string().nullable(),
  passage: sermonPassage,
  author: publicDevotionalAuthorDto,
  readingMinutes: z.number().int().min(1).nullable(),
  publishAt: z.iso.datetime({ offset: true }),
  /** The language this entry is in (the default one when the requested one has no translation). */
  locale: z.string(),
  cover: z.strictObject({ alt: z.string(), image: imageSet }).nullable(),
  /** Whether the reading ends with questions (D-62). */
  hasQuiz: z.boolean(),
  /** `null` while there is no released pair (or none at all). */
  linkedDevotional: publicLinkedDevotionalDto.nullable(),
});
export type PublicDevotionalSummaryDto = z.infer<
  typeof publicDevotionalSummaryDto
>;

export const publicChallengeEditionDto = z.strictObject({
  year: z.number().int(),
  title: z.string(),
  subtitle: z.string().nullable(),
  description: z.string().nullable(),
  seoDescription: z.string().nullable(),
  startsOn: z.string(),
  endsOn: z.string(),
  readings: z.array(challengeReading),
  cover: z.strictObject({ alt: z.string(), image: imageSet }).nullable(),
  /** Earned by completing every day (D-62); `null` when the edition has no badge image. */
  badge: z.strictObject({ name: z.string(), image: imageSet }).nullable(),
  reminderDefaultHour: reminderHour,
  /**
   * The edition already ended: between editions the site shows the last one that ran, read-only
   * (nothing more scores). `false` for the active edition.
   */
  archived: z.boolean(),
});
export type PublicChallengeEditionDto = z.infer<
  typeof publicChallengeEditionDto
>;

/**
 * `GET challenge`: the active edition and its devotionals; between editions the last one that ran
 * (`edition.archived`); `null` when no edition ever ran.
 */
export const publicChallengeDto = z.strictObject({
  locale: z.string(),
  /** The church, so the challenge site never needs the main site's settings. */
  church: z.strictObject({ name: z.string(), url: z.string() }),
  /** The challenge site's own address, as set in the CRM. */
  siteUrl: z.string().nullable(),
  timezone: z.string(),
  edition: publicChallengeEditionDto.nullable(),
  devotionals: z.array(publicDevotionalSummaryDto),
});
export type PublicChallengeDto = z.infer<typeof publicChallengeDto>;

const neighborDto = z
  .strictObject({ day: z.number().int(), slug: z.string(), title: z.string() })
  .nullable();

/** `GET challenge/devotionals/:slug`: a published devotional of the active edition. */
export const publicDevotionalDto = publicDevotionalSummaryDto
  .omit({ state: true })
  .extend({
    slug: z.string(),
    /** `null` for a quiz: there is nothing to read. */
    readingMinutes: z.number().int().min(1).nullable(),
    /** `null` for a quiz. */
    body: publicBlogRichTextDocSchema.nullable(),
    quiz: devotionalQuiz.nullable(),
    seoDescription: z.string().nullable(),
    author: publicDevotionalAuthorDto.extend({ bio: z.string().nullable() }),
    edition: z.strictObject({ year: z.number().int(), title: z.string() }),
    previous: neighborDto,
    next: neighborDto,
    /** The other languages it is published in, for hreflang. */
    alternates: z.array(
      z.strictObject({ locale: z.string(), slug: z.string() }),
    ),
  })
  .strict();
export type PublicDevotionalDto = z.infer<typeof publicDevotionalDto>;
