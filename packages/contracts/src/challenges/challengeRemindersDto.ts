import { z } from "zod";
import {
  CHALLENGE_REMINDER_HOUR_MAX,
  CHALLENGE_REMINDER_ID_MAX_LENGTH,
  CHALLENGE_REMINDER_MINUTE_STEP,
  CHALLENGE_REMINDERS_MAX,
} from "./challengeConstants";

const MINUTES_PER_HOUR = 60;

/** One daily reminder: `id` is chosen by the client and stays stable while the person edits it. */
export const challengeReminderSchema = z.strictObject({
  id: z.string().min(1).max(CHALLENGE_REMINDER_ID_MAX_LENGTH),
  hour: z.number().int().min(0).max(CHALLENGE_REMINDER_HOUR_MAX),
  minute: z
    .number()
    .int()
    .min(0)
    .max(MINUTES_PER_HOUR - CHALLENGE_REMINDER_MINUTE_STEP)
    .refine((minute) => minute % CHALLENGE_REMINDER_MINUTE_STEP === 0, {
      message: `Minutes go in steps of ${CHALLENGE_REMINDER_MINUTE_STEP}`,
    }),
  enabled: z.boolean(),
});
export type ChallengeReminder = z.infer<typeof challengeReminderSchema>;

export const challengeRemindersSchema = z
  .array(challengeReminderSchema)
  .max(CHALLENGE_REMINDERS_MAX)
  .refine((list) => new Set(list.map((item) => item.id)).size === list.length, {
    message: "Reminder ids must be unique",
  });

/**
 * `GET`/`PUT participants/reminders`: the person's reminders plus the separate "today's
 * devotional is out" notice. Used by the site (Web Push); the app keeps its own on the device.
 */
export const challengeReminderSettings = z.strictObject({
  reminders: challengeRemindersSchema,
  releaseNotice: z.boolean(),
});
export type ChallengeReminderSettings = z.infer<
  typeof challengeReminderSettings
>;

/** What the database holds as JSON, or an empty list when it is not a valid one. */
export function parseChallengeReminders(value: unknown): ChallengeReminder[] {
  const parsed = challengeRemindersSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}
