import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";

type ContentItem = Pick<ChallengeDevotionalListItemDto, "live" | "releaseAt" | "day">;

export interface ContentSummary {
  total: number;
  /** Has a live revision. */
  published: number;
  /** Published but its release moment has not come yet. */
  pendingRelease: number;
}

const isPending = (item: ContentItem, now: Date): boolean =>
  item.releaseAt !== null && new Date(item.releaseAt) > now;

/** How much of the edition's content is out, and how much is waiting for its day. */
export function summarizeContent(items: readonly ContentItem[], now: Date): ContentSummary {
  const published = items.filter((item) => item.live !== null);
  return {
    total: items.length,
    published: published.length,
    pendingRelease: published.filter((item) => isPending(item, now)).length,
  };
}

/** The next contents to be released (published or not), soonest first. */
export function upcomingContent<T extends ContentItem>(
  items: readonly T[],
  now: Date,
  limit: number,
): T[] {
  return items
    .filter((item) => isPending(item, now))
    .sort((a, b) => Date.parse(a.releaseAt ?? "") - Date.parse(b.releaseAt ?? ""))
    .slice(0, limit);
}
