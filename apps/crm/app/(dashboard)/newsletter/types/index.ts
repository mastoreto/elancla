import type { NewsletterSubscriberStatus } from "@ancla/contracts";

/** `all` or one subscriber state. */
export type SubscriberStatusFilter = "all" | NewsletterSubscriberStatus;

export interface SubscriberFilters {
  /** Matched against the email, ignoring case. */
  search: string;
  status: SubscriberStatusFilter;
}

export type NewsletterTab = "issues" | "subscribers";
