import { type NewsletterIssueDto, newsletterIssueListDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerNewsletterApiClient } from "@/lib/api/createServerNewsletterApiClient";

const HTTP_FORBIDDEN = 403;

/** The issues, in the API's order. A role that cannot read them does not learn the page exists. */
export async function loadNewsletterIssues(
  client: ServerNewsletterApiClient,
): Promise<NewsletterIssueDto[]> {
  const response = await client.content.newsletter.issues.$get();
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (!response.ok) throw new Error(`Could not load the newsletter issues (${response.status})`);
  // The client types the recursive rich text body as loose JSON; the contract schema restores it.
  return newsletterIssueListDto.parse(await response.json()).items;
}
