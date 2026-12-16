import type { ChallengeReminderSettings } from "@ancla/contracts";
import { saveReminderSettings as saveRow } from "../../data";

/** Replaces the person's reminders and release notice; the body is already validated. */
export async function saveReminderSettings(
  participantId: string,
  settings: ChallengeReminderSettings,
): Promise<ChallengeReminderSettings> {
  await saveRow(participantId, settings);
  return settings;
}
