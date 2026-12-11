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
});
export type ProgressEntryDto = z.infer<typeof progressEntryDto>;

/** `GET participants/progress`: the days read in the active edition (empty without one). */
export const participantProgressDto = z.strictObject({
  year: z.number().int().nullable(),
  entries: z.array(progressEntryDto),
});
export type ParticipantProgressDto = z.infer<typeof participantProgressDto>;
