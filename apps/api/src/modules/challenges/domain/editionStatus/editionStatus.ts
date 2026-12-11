import type { ChallengeEditionStatus } from "@ancla/contracts";

export interface EditionStatusInput {
  isActive: boolean;
  /** `YYYY-MM-DD`. */
  endsOn: string;
  firstActivatedAt: Date | null;
}

/**
 * The life of an edition: the active one is `live`; else one whose last day is past is `finished`;
 * else one that was active once is `paused`; else it is still a `draft`. `today` is a church date.
 */
export function deriveEditionStatus(
  { isActive, endsOn, firstActivatedAt }: EditionStatusInput,
  today: string,
): ChallengeEditionStatus {
  if (isActive) return "live";
  if (endsOn < today) return "finished";
  return firstActivatedAt ? "paused" : "draft";
}
