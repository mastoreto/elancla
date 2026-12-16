export type VoteOutcome = "approved" | "rejected" | "pending";

interface VoteCount {
  approvals: number;
  rejections: number;
  /** Votes either side needs: the quorum is a majority of the board, so reaching it settles the matter. */
  quorum: number;
}

/** The board's decision on a pending expense (D-69): the first side to reach the quorum wins. */
export function decideVotes({
  approvals,
  rejections,
  quorum,
}: VoteCount): VoteOutcome {
  if (approvals >= quorum) return "approved";
  if (rejections >= quorum) return "rejected";
  return "pending";
}
