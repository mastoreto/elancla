import { z } from "zod";
import { DEVOTIONAL_DAY_MAX } from "./challengeConstants";

/*
 * The ranking of an edition (D-62). Points come from `scoreProgress`; each content counts in the
 * week of its day (`challengeWeekOf`), even when it was completed later. Positions follow standard
 * competition ranking: equal points share a position and the next one is skipped (1, 2, 2, 4).
 */

/** `week` omitted = the total of the edition. */
const week = z.coerce
  .number()
  .int()
  .min(1)
  .max(Math.ceil(DEVOTIONAL_DAY_MAX / 7));

export const challengeRankingQuery = z.object({
  editionId: z.uuid(),
  week: week.optional(),
});
export type ChallengeRankingQuery = z.infer<typeof challengeRankingQuery>;

export const challengeRankingRowDto = z.strictObject({
  position: z.number().int().min(1),
  participantId: z.uuid(),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  readings: z.number().int().min(0),
  quizzes: z.number().int().min(0),
  correctAnswers: z.number().int().min(0),
  /** Days of the period completed late after the grace save was spent: they count half. */
  halvedDays: z.number().int().min(0),
  /** Times the person left a quiz in the period. */
  leaves: z.number().int().min(0),
  /** What those leaves took off, leaves x 7.5 (before the floor of each quiz at 0). */
  penaltyPoints: z.number().min(0).multipleOf(0.5),
  /** Multiples of 0.5: leaving a quiz costs 7.5. */
  points: z.number().min(0).multipleOf(0.5),
});
export type ChallengeRankingRowDto = z.infer<typeof challengeRankingRowDto>;

/** `GET /challenges/ranking`: every participant with a name or an email, best first. */
export const challengeRankingDto = z.strictObject({
  /** The week asked for; `null` = the whole edition. */
  week: z.number().int().nullable(),
  /** How many weeks the edition spans (the last one may be partial). */
  weeks: z.number().int().min(0),
  items: z.array(challengeRankingRowDto),
});
export type ChallengeRankingDto = z.infer<typeof challengeRankingDto>;

/** `GET {church}/challenge/ranking?week=` (challenge site key; `x-participant-token` optional). */
export const publicChallengeRankingQuery = z.object({
  week: week.optional(),
  /** `church` = only the caller's church (plan 1.15); the default is everyone. */
  scope: z.enum(["all", "church"]).optional(),
});
export type PublicChallengeRankingQuery = z.infer<
  typeof publicChallengeRankingQuery
>;

export const publicChallengeRankingEntryDto = z.strictObject({
  position: z.number().int().min(1),
  /** `null` unless the participant chose to show their name: the site writes "Anónimo". */
  name: z.string().nullable(),
  points: z.number().min(0).multipleOf(0.5),
});
export type PublicChallengeRankingEntryDto = z.infer<
  typeof publicChallengeRankingEntryDto
>;

export const publicChallengeRankingDto = z.strictObject({
  /** The week asked for; `null` = the whole edition. */
  week: z.number().int().nullable(),
  /** The week the edition is in now (the last released day's); `null` without an active edition. */
  currentWeek: z.number().int().nullable(),
  /** How many weeks the edition spans; 0 without an active edition. */
  weeks: z.number().int().min(0),
  /** `church` when the ranking is the caller's church only. */
  scope: z.enum(["all", "church"]).optional(),
  /** Name of the church of a `church` ranking. */
  churchName: z.string().optional(),
  /** The ten best, only people with points. */
  top: z.array(publicChallengeRankingEntryDto),
  /** The calling participant (valid token, with points in this period); absent otherwise. */
  me: z
    .strictObject({
      position: z.number().int().min(1),
      points: z.number().min(0).multipleOf(0.5),
    })
    .optional(),
});
export type PublicChallengeRankingDto = z.infer<
  typeof publicChallengeRankingDto
>;

export const PUBLIC_RANKING_SIZE = 10;
