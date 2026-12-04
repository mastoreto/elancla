import type { NewsletterIssueDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { countRecipientsMissingIssue, type IssueRow } from "../../data";
import { toNewsletterIssueDto } from "../../mappers";

/** The issue as the CRM reads it, with how many confirmed subscribers are still missing. */
export async function toIssueDto(
  organizationId: string,
  row: IssueRow,
): Promise<NewsletterIssueDto> {
  const pending =
    row.status === "SENT"
      ? 0
      : await countRecipientsMissingIssue(db, organizationId, row.id);
  return toNewsletterIssueDto(row, pending);
}
