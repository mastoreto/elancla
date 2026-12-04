import type { NewsletterIssueDto } from "@ancla/contracts";
import { Info } from "lucide-react";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { issueStatusLabel, issueStatusTone } from "../../../utils/issueStatus";
import { describeIssueRecipients } from "../../utils/issueRecipients";

const issueStatusSummaryNewsletterPage = {
  container: cn("flex flex-col gap-3"),
  row: cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] bg-secondary px-4 py-3"),
  recipients: cn("text-[13.5px] text-[var(--tinta-suave)]"),
  notice: cn(
    "flex items-start gap-2.5 rounded-[18px] bg-[var(--oro-50)] px-4 py-3.5",
    "text-[13px] leading-normal text-[var(--tinta-suave)]",
  ),
  noticeIcon: cn("mt-0.5 size-4 shrink-0"),
};

interface IssueStatusSummaryProps {
  issue: NewsletterIssueDto;
  /** Why the form is read-only; nothing is shown when the issue can be edited. */
  notice: string | null;
}

/** The state of a saved issue, who gets it, and why it cannot be edited (when it cannot). */
export function IssueStatusSummary({ issue, notice }: IssueStatusSummaryProps) {
  return (
    <div className={issueStatusSummaryNewsletterPage.container}>
      <div className={issueStatusSummaryNewsletterPage.row}>
        <StatusPill data-testid="issue-status" tone={issueStatusTone(issue.status)}>
          {issueStatusLabel(issue.status)}
        </StatusPill>
        <span
          className={issueStatusSummaryNewsletterPage.recipients}
          data-testid="issue-recipients"
        >
          {describeIssueRecipients(issue.status, issue.recipients)}
        </span>
      </div>
      {notice ? (
        <div className={issueStatusSummaryNewsletterPage.notice} role="note">
          <Info aria-hidden="true" className={issueStatusSummaryNewsletterPage.noticeIcon} />
          <span>{notice}</span>
        </div>
      ) : null}
    </div>
  );
}
