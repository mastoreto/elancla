import type { NewsletterIssueDto } from "@ancla/contracts";

/** "delivered / total" once the send started; a draft has no recipients yet. */
export function issueRecipientsLabel(
  issue: Pick<NewsletterIssueDto, "status" | "recipients">,
): string {
  if (issue.status === "DRAFT") return "—";
  const { delivered, pending } = issue.recipients;
  return `${delivered} / ${delivered + pending}`;
}
