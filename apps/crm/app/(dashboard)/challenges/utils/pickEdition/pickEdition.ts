import type { ChallengeEditionDto } from "@ancla/contracts";

/**
 * The edition a screen shows: the one of the asked year (`?edicion=2027`), else the active one,
 * else the one of the current year, else the latest.
 */
export function pickEdition(
  editions: readonly ChallengeEditionDto[],
  requestedYear: string | undefined,
  currentYear: number,
): ChallengeEditionDto | null {
  const asked = requestedYear ? Number(requestedYear) : Number.NaN;
  return (
    editions.find((edition) => edition.year === asked) ??
    editions.find((edition) => edition.isActive) ??
    editions.find((edition) => edition.year === currentYear) ??
    latestEdition(editions)
  );
}

function latestEdition(editions: readonly ChallengeEditionDto[]): ChallengeEditionDto | null {
  return editions.reduce<ChallengeEditionDto | null>(
    (latest, edition) => (latest === null || edition.year > latest.year ? edition : latest),
    null,
  );
}
