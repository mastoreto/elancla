import type { SummaryItemId } from "@ancla/contracts";

/** The order of the summary when no role set one. */
export const DEFAULT_SUMMARY_ORDER: readonly SummaryItemId[] = [
  "treasury.balances",
  "treasury.recentMovements",
  "my.requests",
  "my.budgetMovements",
  "calendar.pending",
  "treasury.pendingApprovals",
  "treasury.projectBudgets",
  "quickActions",
  "treasury.notes",
  "editorial.inbox",
  "blog.stats",
  "sermons.stats",
  "podcasts.stats",
  "events.upcoming",
];
