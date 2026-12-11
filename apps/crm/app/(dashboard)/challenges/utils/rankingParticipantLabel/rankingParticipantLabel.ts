import type { ChallengeRankingRowDto } from "@ancla/contracts";

/** Who a ranking row is: the name when there is one, else the email. */
export function rankingParticipantLabel(
  row: Pick<ChallengeRankingRowDto, "displayName" | "email">,
): string {
  return row.displayName?.trim() || row.email || "—";
}
