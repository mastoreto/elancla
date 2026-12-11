import type { ChallengeParticipantListItemDto } from "@ancla/contracts";

/** The participants whose email or name contains the search, ignoring case and accents. */
export function filterParticipants(
  participants: readonly ChallengeParticipantListItemDto[],
  search: string,
): ChallengeParticipantListItemDto[] {
  const needle = normalize(search.trim());
  if (needle === "") return [...participants];
  return participants.filter((participant) =>
    normalize(`${participant.email} ${participant.displayName ?? ""}`).includes(needle),
  );
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
