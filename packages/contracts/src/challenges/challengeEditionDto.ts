import { z } from "zod";
import { calendarDate } from "../calendar";
import { sermonPassage } from "../sermons";
import {
  CHALLENGE_BADGE_NAME_MAX_LENGTH,
  CHALLENGE_COVER_ALT_MAX_LENGTH,
  CHALLENGE_DESCRIPTION_MAX_LENGTH,
  CHALLENGE_EDITION_STATUSES,
  CHALLENGE_READINGS_MAX_COUNT,
  CHALLENGE_RELEASE_DEFAULT_HOUR,
  CHALLENGE_RELEASE_HOUR_MAX,
  CHALLENGE_RELEASE_MODES,
  CHALLENGE_REMINDER_DEFAULT_HOUR,
  CHALLENGE_REMINDER_HOUR_MAX,
  CHALLENGE_SEO_DESCRIPTION_MAX_LENGTH,
  CHALLENGE_SUBTITLE_MAX_LENGTH,
  CHALLENGE_TITLE_MAX_LENGTH,
  CHALLENGE_YEAR_MAX,
  CHALLENGE_YEAR_MIN,
} from "./challengeConstants";

const LOCALE_PATTERN = /^[a-z]{2}(-[A-Z]{2})?$/;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .default(null);

export const reminderHour = z
  .number()
  .int()
  .min(0)
  .max(CHALLENGE_REMINDER_HOUR_MAX);

export const releaseHour = z
  .number()
  .int()
  .min(0)
  .max(CHALLENGE_RELEASE_HOUR_MAX);

const endsOnOrAfterStart = ({
  startsOn,
  endsOn,
}: {
  startsOn: string;
  endsOn: string;
}): boolean => endsOn >= startsOn;

/** A book (or part of it) the edition reads, with the days it covers: "Efesios 1–6, 13–18 ene". */
export const challengeReading = z
  .strictObject({
    passage: sermonPassage,
    startsOn: calendarDate,
    endsOn: calendarDate,
  })
  .refine(endsOnOrAfterStart, {
    path: ["endsOn"],
    message: "The reading cannot end before it starts",
  });
export type ChallengeReading = z.infer<typeof challengeReading>;

/** One language of an edition. */
export const challengeEditionTranslation = z.strictObject({
  title: z.string().trim().min(1).max(CHALLENGE_TITLE_MAX_LENGTH),
  subtitle: optionalText(CHALLENGE_SUBTITLE_MAX_LENGTH),
  description: optionalText(CHALLENGE_DESCRIPTION_MAX_LENGTH),
  seoDescription: optionalText(CHALLENGE_SEO_DESCRIPTION_MAX_LENGTH),
  /** The badge earned by completing the edition (D-62): "Desafío de Verano 2027 · Génesis". */
  badgeName: optionalText(CHALLENGE_BADGE_NAME_MAX_LENGTH),
});
export type ChallengeEditionTranslation = z.infer<
  typeof challengeEditionTranslation
>;

const editionFields = {
  year: z.number().int().min(CHALLENGE_YEAR_MIN).max(CHALLENGE_YEAR_MAX),
  startsOn: calendarDate,
  endsOn: calendarDate,
  readings: z
    .array(challengeReading)
    .max(CHALLENGE_READINGS_MAX_COUNT)
    .default([]),
  /** A `contentImage`; without one the site shows its default summer photo. */
  coverMediaId: z.uuid().nullable().default(null),
  coverAlt: optionalText(CHALLENGE_COVER_ALT_MAX_LENGTH),
  /** A `contentImage` with the edition's badge; without one the badge is not offered. */
  badgeMediaId: z.uuid().nullable().default(null),
  /** When reminders go out for people who did not pick an hour (church time zone). */
  reminderDefaultHour: reminderHour.default(CHALLENGE_REMINDER_DEFAULT_HOUR),
  /** How the days are released (see `releaseAt` in the API). */
  releaseMode: z.enum(CHALLENGE_RELEASE_MODES).default("DAILY"),
  /** The hour of day (church time zone) a day is released. */
  releaseHour: releaseHour.default(CHALLENGE_RELEASE_DEFAULT_HOUR),
  translations: z
    .record(z.string().regex(LOCALE_PATTERN), challengeEditionTranslation)
    .refine((translations) => Object.keys(translations).length > 0, {
      message: "At least one language is required",
    }),
};

/**
 * `POST /challenges/editions`. An edition is not editorial content: it is edited directly (with
 * audit) and goes public by being the active one. That the default language is present and that
 * the cover belongs to the organization is checked by the API.
 */
export const createChallengeEditionBody = z
  .strictObject(editionFields)
  .refine(endsOnOrAfterStart, {
    path: ["endsOn"],
    message: "The edition cannot end before it starts",
  });
export type CreateChallengeEditionBody = z.infer<
  typeof createChallengeEditionBody
>;

/** `PUT /challenges/editions/{id}`: the whole edition plus the version it was read at (409 stale). */
export const updateChallengeEditionBody = z
  .strictObject({ ...editionFields, version: z.number().int().min(1) })
  .refine(endsOnOrAfterStart, {
    path: ["endsOn"],
    message: "The edition cannot end before it starts",
  });
export type UpdateChallengeEditionBody = z.infer<
  typeof updateChallengeEditionBody
>;

export const challengeEditionDto = z.strictObject({
  id: z.uuid(),
  year: z.number().int(),
  startsOn: calendarDate,
  endsOn: calendarDate,
  readings: z.array(challengeReading),
  coverMediaId: z.uuid().nullable(),
  coverAlt: z.string().nullable(),
  badgeMediaId: z.uuid().nullable(),
  reminderDefaultHour: reminderHour,
  /** The one the challenge site shows (D-61): at most one per church. */
  isActive: z.boolean(),
  releaseMode: z.enum(CHALLENGE_RELEASE_MODES),
  releaseHour,
  /** `live` (active), `finished` (ended), `paused` (was active once) or `draft` (never). */
  status: z.enum(CHALLENGE_EDITION_STATUSES),
  version: z.number().int(),
  translations: z.record(z.string(), challengeEditionTranslation),
  devotionalCount: z.number().int().min(0),
});
export type ChallengeEditionDto = z.infer<typeof challengeEditionDto>;

export const challengeEditionListDto = z.strictObject({
  items: z.array(challengeEditionDto),
});
export type ChallengeEditionListDto = z.infer<typeof challengeEditionListDto>;

/** `PUT /challenges/active-edition`: `null` leaves the site without an active edition. */
export const setActiveChallengeEditionBody = z.strictObject({
  editionId: z.uuid().nullable(),
});
export type SetActiveChallengeEditionBody = z.infer<
  typeof setActiveChallengeEditionBody
>;

/** `POST /challenges/editions/{id}/extend`: moves the end date later (never earlier). */
export const extendChallengeEditionBody = z.strictObject({
  endsOn: calendarDate,
  version: z.number().int().min(1),
});
export type ExtendChallengeEditionBody = z.infer<
  typeof extendChallengeEditionBody
>;
