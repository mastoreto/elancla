import { z } from "zod";
import {
  DEVOTIONAL_DAY_MAX,
  DEVOTIONAL_QUIZ_MAX_QUESTIONS,
} from "./challengeConstants";

/*
 * A participant's progress in the active edition (D-62). Devotionals are named by their day: the
 * public contract carries no ids.
 */

export const challengeDayParams = z.object({
  day: z.coerce.number().int().min(1).max(DEVOTIONAL_DAY_MAX),
});

/**
 * `PUT participants/progress/{day}`: marks the day read. `readAt` lets an offline device sync when
 * it really read; the API clamps it between the publication and now.
 */
export const markDayReadBody = z.strictObject({
  readAt: z.iso.datetime({ offset: true }).optional(),
  /** The option picked for each question, in order. */
  quizAnswers: z
    .array(z.number().int().min(0))
    .max(DEVOTIONAL_QUIZ_MAX_QUESTIONS)
    .optional(),
});
export type MarkDayReadBody = z.infer<typeof markDayReadBody>;

export const progressEntryDto = z.strictObject({
  day: z.number().int(),
  readAt: z.iso.datetime({ offset: true }),
  quizAnswers: z.array(z.number().int()).nullable(),
  /** The day's quiz was answered: with a server-graded attempt or, before it, with `quizAnswers`. */
  quizAnswered: z.boolean(),
});
export type ProgressEntryDto = z.infer<typeof progressEntryDto>;

/** The points of a participant in the active edition (`scoreProgress`), in total and by week. */
export const participantPointsDto = z.strictObject({
  /** Multiples of 0.5: leaving a quiz costs 7.5. */
  total: z.number().min(0).multipleOf(0.5),
  /** Week number (1-based, the week of each content's day) to points; weeks without points are absent. */
  byWeek: z.record(z.string(), z.number().min(0).multipleOf(0.5)),
});
export type ParticipantPointsDto = z.infer<typeof participantPointsDto>;

/** `GET participants/progress`: the days read in the active edition (empty without one). */
export const participantProgressDto = z.strictObject({
  year: z.number().int().nullable(),
  entries: z.array(progressEntryDto),
  points: participantPointsDto,
});
export type ParticipantProgressDto = z.infer<typeof participantProgressDto>;
