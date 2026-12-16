import type { ChallengeReminderSettings } from "@ancla/contracts";
import { findReminderSettings } from "../../data";

export function getReminderSettings(
  participantId: string,
): Promise<ChallengeReminderSettings> {
  return findReminderSettings(participantId);
}
