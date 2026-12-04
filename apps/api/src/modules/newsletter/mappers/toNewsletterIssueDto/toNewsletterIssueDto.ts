import { type NewsletterIssueDto, richTextDocSchema } from "@ancla/contracts";
import type { IssueRow } from "../../data";

/**
 * `pending` is how many confirmed subscribers are still missing (it is computed by the caller: it
 * depends on the subscribers, not on the issue). A sent issue has none: whoever subscribes later
 * does not get an old issue.
 */
export function toNewsletterIssueDto(
  row: IssueRow,
  pending: number,
): NewsletterIssueDto {
  return {
    id: row.id,
    version: row.version,
    status: row.status,
    postIds: row.postIds,
    translations: Object.fromEntries(
      row.translations.map(({ locale, subject, body }) => [
        locale,
        { subject, body: richTextDocSchema.parse(body) },
      ]),
    ),
    recipients: {
      delivered: row._count.deliveries,
      pending: row.status === "SENT" ? 0 : pending,
    },
    createdAt: row.createdAt.toISOString(),
    sentAt: row.sentAt?.toISOString() ?? null,
  };
}
