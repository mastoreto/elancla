import type { NewsletterIssueDto } from "@ancla/contracts";
import Link from "next/link";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { formatIsoDay } from "../../utils/formatIsoDay";
import { issueRecipientsLabel } from "../../utils/issueRecipients";
import { issueStatusLabel, issueStatusTone } from "../../utils/issueStatus";
import { issueSubject } from "../../utils/issueSubject";

const issueRowNewsletterPage = {
  container: cn(
    "flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[20px] px-3 py-2.5 transition-colors",
    "hover:bg-[var(--oro-50)] focus-visible:bg-[var(--oro-50)]",
  ),
  main: cn("flex min-w-0 flex-1 basis-60 flex-col gap-0.5"),
  subject: cn("truncate text-[15px] font-bold"),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  recipients: cn("w-20 text-right text-[13px] text-[var(--tinta-suave)] tabular-nums"),
};

interface IssueRowProps {
  issue: NewsletterIssueDto;
  defaultLocale: string;
}

/** One issue of the list: subject, when it was sent or created, state and delivered recipients. */
export function IssueRow({ issue, defaultLocale }: IssueRowProps) {
  const subject = issueSubject(issue, defaultLocale);
  const when = issue.sentAt
    ? `Enviado el ${formatIsoDay(issue.sentAt)}`
    : `Creado el ${formatIsoDay(issue.createdAt)}`;
  return (
    <Link
      className={issueRowNewsletterPage.container}
      data-testid="issue-row"
      href={getChurchRoutePath("newsletter", issue.id)}
    >
      <span className={issueRowNewsletterPage.main}>
        <span
          className={cn(
            issueRowNewsletterPage.subject,
            !subject && issueRowNewsletterPage.untitled,
          )}
        >
          {subject ?? "Sin asunto"}
        </span>
        <span className={issueRowNewsletterPage.meta}>{when}</span>
      </span>
      <StatusPill tone={issueStatusTone(issue.status)}>{issueStatusLabel(issue.status)}</StatusPill>
      <span className={issueRowNewsletterPage.recipients} title="Entregados / destinatarios">
        {issueRecipientsLabel(issue)}
      </span>
    </Link>
  );
}
