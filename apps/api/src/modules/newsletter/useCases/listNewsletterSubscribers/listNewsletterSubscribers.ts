import type {
  NewsletterSubscriberListDto,
  NewsletterSubscribersQuery,
} from "@ancla/contracts";
import { toPage } from "../../../../core/http";
import { countSubscribersByStatus, listSubscriberRows } from "../../data";
import { toNewsletterSubscriberDto } from "../../mappers";

export async function listNewsletterSubscribers(
  organizationId: string,
  query: NewsletterSubscribersQuery,
): Promise<NewsletterSubscriberListDto> {
  const [rows, counts] = await Promise.all([
    listSubscriberRows(organizationId, query),
    countSubscribersByStatus(organizationId),
  ]);
  const page = toPage(rows, query.limit);
  return {
    items: page.items.map(toNewsletterSubscriberDto),
    nextCursor: page.nextCursor,
    counts,
  };
}
