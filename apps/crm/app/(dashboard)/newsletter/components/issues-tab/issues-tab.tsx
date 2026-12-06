import type { NewsletterIssueDto } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import { ISSUES_TABLE_COLUMNS, ISSUES_TABLE_HEADERS, IssueRow } from "../issue-row";

const issuesTabNewsletterPage = {
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface IssuesTabProps {
  issues: readonly NewsletterIssueDto[];
  defaultLocale: string;
}

/** The issues, newest first as the API sends them. */
export function IssuesTab({ issues, defaultLocale }: IssuesTabProps) {
  return (
    <BoardCard>
      {issues.length === 0 ? (
        <p className={issuesTabNewsletterPage.empty}>Todavía no hay envíos.</p>
      ) : (
        <>
          <BoardTableHead columns={ISSUES_TABLE_COLUMNS} labels={ISSUES_TABLE_HEADERS} />
          <BoardTableList>
            {issues.map((issue) => (
              <IssueRow defaultLocale={defaultLocale} issue={issue} key={issue.id} />
            ))}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
