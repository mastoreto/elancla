import type { FlaggedAttemptDto } from "@ancla/contracts";

/** Who made a flagged attempt: the name, else the email; anonymous people have neither. */
export function flaggedParticipantLabel(
  attempt: Pick<FlaggedAttemptDto, "displayName" | "email">,
): string {
  return attempt.displayName?.trim() || attempt.email || "Anónimo";
}
