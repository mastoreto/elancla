import type { NewsletterIssueDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { requireIssueRow } from "../requireIssueRow";
import { toIssueDto } from "../toIssueDto";

export async function getNewsletterIssue(
  organizationId: string,
  id: string,
): Promise<NewsletterIssueDto> {
  return toIssueDto(
    organizationId,
    await requireIssueRow(db, organizationId, id),
  );
}
