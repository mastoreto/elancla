import type { NewsletterSubscriberDto } from "@ancla/contracts";
import type { SubscriberFilters } from "../../types";

export const NO_SUBSCRIBER_FILTERS: SubscriberFilters = { search: "", status: "all" };

/** Search (email, ignoring case) and state; both must match. */
export function filterSubscribers(
  subscribers: readonly NewsletterSubscriberDto[],
  filters: SubscriberFilters,
): NewsletterSubscriberDto[] {
  const query = filters.search.trim().toLowerCase();
  return subscribers.filter(
    (subscriber) =>
      (query === "" || subscriber.email.toLowerCase().includes(query)) &&
      (filters.status === "all" || subscriber.status === filters.status),
  );
}
