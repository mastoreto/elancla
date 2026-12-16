import type { ChallengeRecoveryKind } from "../challengeScore";

/*
 * The "salvada de gracia": the first time a participant completes a late day in an edition, the
 * streak break is forgiven. Every day that was overdue then keeps its full points; any day that
 * becomes overdue afterwards is completed at half. Pure and shared by the API, the site and the
 * app so all of them tell the same story.
 */

/** What a participant has used of their one grace save in the shown edition. */
export interface StreakGrace {
  used: boolean;
  /** The last day that was overdue when the grace was used; `null` while it is unused. */
  coveredThroughDay: number | null;
}

export const NO_GRACE_USED: StreakGrace = {
  used: false,
  coveredThroughDay: null,
};

/** What completing an overdue day now is worth: all its points, or half of them. */
export type LateDayValue = "full" | "half";

/**
 * The value of completing `day` late. While the grace is unused it is `full` (and using it is
 * what completing the first overdue day does); afterwards only the days it covered stay `full`.
 */
export function lateDayValue(grace: StreakGrace, day: number): LateDayValue {
  if (!grace.used) return "full";
  return grace.coveredThroughDay !== null && day <= grace.coveredThroughDay
    ? "full"
    : "half";
}

/** The recovery a late day gets, as it is stored on its progress row. */
export function lateDayRecovery(
  grace: StreakGrace,
  day: number,
): ChallengeRecoveryKind {
  return grace.used && lateDayValue(grace, day) === "half" ? "halved" : "grace";
}

/**
 * What to tell a participant about an overdue day: that the grace save is still theirs
 * (`available`: using it is what completing the day does), that it covers this day (`covered`),
 * or that it was spent and the day now counts half (`half`).
 */
export type GraceNoticeKind = "available" | "covered" | "half";

export function graceNoticeKind(
  grace: StreakGrace,
  day: number,
): GraceNoticeKind {
  if (!grace.used) return "available";
  return lateDayValue(grace, day) === "full" ? "covered" : "half";
}

/**
 * Whether the edition releases day by day (its days do not all come out at the same instant):
 * only then can a day be late. An edition that opens everything at the start has no late days,
 * so the grace save does not apply and clients say nothing about it.
 */
export function releasesDayByDay(
  releases: readonly (string | Date)[],
): boolean {
  return (
    new Set(releases.map((release) => new Date(release).getTime())).size > 1
  );
}
