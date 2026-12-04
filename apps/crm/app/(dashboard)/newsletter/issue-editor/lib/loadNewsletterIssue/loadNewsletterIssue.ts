import { type NewsletterIssueDto, newsletterIssueDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerNewsletterApiClient } from "@/lib/api/createServerNewsletterApiClient";

/** Statuses that mean "this issue is not for you": a bad id, no permission or no such issue. */
const NOT_FOUND_STATUSES = [400, 403, 404];

/** Loads one issue; a missing one (or one the role cannot see) is a 404 page. */
export async function loadNewsletterIssue(
  api: ServerNewsletterApiClient,
  id: string,
): Promise<NewsletterIssueDto> {
  const response = await api.content.newsletter.issues[":id"].$get({ param: { id } });
  if (NOT_FOUND_STATUSES.includes(response.status)) notFound();
  if (!response.ok) throw new Error(`Could not load the issue (${response.status})`);
  return newsletterIssueDto.parse(await response.json());
}
