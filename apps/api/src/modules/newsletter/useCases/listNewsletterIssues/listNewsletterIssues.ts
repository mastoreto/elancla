import type { NewsletterIssueListDto } from "@ancla/contracts";
import { listIssueRows } from "../../data";
import { toIssueDto } from "../toIssueDto";

// ponytail: one count per issue; fine for a handful of issues, group the counts if they pile up.
export async function listNewsletterIssues(
  organizationId: string,
): Promise<NewsletterIssueListDto> {
  const rows = await listIssueRows(organizationId);
  return {
    items: await Promise.all(
      rows.map((row) => toIssueDto(organizationId, row)),
    ),
  };
}
