import type { NewsletterIssueDto } from "@ancla/contracts";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { formatIsoDay } from "../../utils/formatIsoDay";
import { issueRecipientsLabel } from "../../utils/issueRecipients";
import { issueStatusLabel, issueStatusTone } from "../../utils/issueStatus";
import { issueSubject } from "../../utils/issueSubject";

/** Shared by the table head and every row so the columns stay aligned. */
export const ISSUES_TABLE_COLUMNS = "minmax(0,2.4fr) minmax(0,1.2fr) minmax(0,1fr) 120px";
export const ISSUES_TABLE_HEADERS = ["Asunto", "Fecha", "Estado", "Entregados"];

const issueRowNewsletterPage = {
  subject: cn(
    "min-w-0 basis-full truncate text-[15px] font-bold sm:basis-auto",
    boardTableRowLinkClass,
  ),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  muted: cn("truncate text-[13px] text-[var(--tinta-suave)] tabular-nums"),
};

interface IssueRowProps {
  issue: NewsletterIssueDto;
  defaultLocale: string;
}

/** One issue of the table: subject, when it was sent or created, state and delivered recipients. */
export function IssueRow({ issue, defaultLocale }: IssueRowProps) {
  const subject = issueSubject(issue, defaultLocale);
  const when = issue.sentAt
    ? `Enviado el ${formatIsoDay(issue.sentAt)}`
    : `Creado el ${formatIsoDay(issue.createdAt)}`;
  return (
    <BoardTableRow columns={ISSUES_TABLE_COLUMNS} data-testid="issue-row">
      <Link
        className={cn(issueRowNewsletterPage.subject, !subject && issueRowNewsletterPage.untitled)}
        href={getChurchRoutePath("newsletter", issue.id)}
      >
        {subject ?? "Sin asunto"}
      </Link>
      <span className={issueRowNewsletterPage.muted}>{when}</span>
      <span>
        <StatusPill tone={issueStatusTone(issue.status)}>
          {issueStatusLabel(issue.status)}
        </StatusPill>
      </span>
      <span className={issueRowNewsletterPage.muted} title="Entregados / destinatarios">
        {issueRecipientsLabel(issue)}
      </span>
    </BoardTableRow>
  );
}
