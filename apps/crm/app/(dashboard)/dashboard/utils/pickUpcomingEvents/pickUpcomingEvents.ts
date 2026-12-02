import type { EventListItemDto } from "@ancla/contracts";

/** The next `limit` events that are still on: not cancelled and not over by `today` (YYYY-MM-DD). */
export function pickUpcomingEvents(
  events: readonly EventListItemDto[],
  today: string,
  limit: number,
): EventListItemDto[] {
  return events
    .filter((event) => event.status !== "cancelled")
    .filter((event) => (event.endDate ?? event.startDate ?? "") >= today)
    .sort((left, right) => (left.startDate ?? "").localeCompare(right.startDate ?? ""))
    .slice(0, limit);
}
