import type { EditorialStateDto } from "@ancla/contracts";

export interface EditorialItem {
  live: { state: EditorialStateDto } | null;
  working: { state: EditorialStateDto } | null;
}

export interface ContentCounts {
  published: number;
  inReview: number;
  drafts: number;
}

/** A published item with a newer draft counts in both: it is live and it has work pending. */
export function countByState(items: readonly EditorialItem[]): ContentCounts {
  const counts = { published: 0, inReview: 0, drafts: 0 };
  for (const { live, working } of items) {
    if (live?.state === "published") counts.published += 1;
    if (working?.state === "in_review") counts.inReview += 1;
    if (working?.state === "draft" || working?.state === "changes_requested") counts.drafts += 1;
  }
  return counts;
}
