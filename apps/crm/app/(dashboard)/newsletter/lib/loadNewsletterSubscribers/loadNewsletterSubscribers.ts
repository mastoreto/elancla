import type { NewsletterSubscriberCountsDto, NewsletterSubscriberDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerNewsletterApiClient } from "@/lib/api/createServerNewsletterApiClient";

const HTTP_FORBIDDEN = 403;
const SUBSCRIBERS_PAGE_LIMIT = "100";
// Defensive cap: 20 pages of 100 is far above any list this church will have.
const SUBSCRIBERS_MAX_PAGES = 20;

export interface LoadedSubscribers {
  items: NewsletterSubscriberDto[];
  /** Totals per state of the whole list, as the API counts them. */
  counts: NewsletterSubscriberCountsDto;
}

/** Every subscriber, following `nextCursor` page by page. */
export async function loadNewsletterSubscribers(
  client: ServerNewsletterApiClient,
): Promise<LoadedSubscribers> {
  const items: NewsletterSubscriberDto[] = [];
  let cursor: string | undefined;
  let counts: NewsletterSubscriberCountsDto = { PENDING: 0, CONFIRMED: 0, UNSUBSCRIBED: 0 };

  for (let page = 0; page < SUBSCRIBERS_MAX_PAGES; page += 1) {
    const response = await client.content.newsletter.subscribers.$get({
      query: { limit: SUBSCRIBERS_PAGE_LIMIT, ...(cursor ? { cursor } : {}) },
    });
    if (response.status === HTTP_FORBIDDEN) notFound();
    if (!response.ok) throw new Error(`Could not load the subscribers (${response.status})`);
    const body = await response.json();
    items.push(...body.items);
    counts = body.counts;
    if (body.nextCursor === null) break;
    cursor = body.nextCursor;
  }
  return { items, counts };
}
