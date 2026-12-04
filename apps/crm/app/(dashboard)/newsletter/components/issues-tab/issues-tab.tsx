import type { NewsletterIssueDto } from "@ancla/contracts";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";
import { IssueRow } from "../issue-row";

const issuesTabNewsletterPage = {
  list: cn("flex flex-col gap-1"),
  legend: cn("flex justify-end gap-4 px-3 text-xs font-bold text-[var(--tinta-apagada)]"),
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
        <div className={issuesTabNewsletterPage.list}>
          <div aria-hidden="true" className={issuesTabNewsletterPage.legend}>
            <span>Estado</span>
            <span>Entregados</span>
          </div>
          {issues.map((issue) => (
            <IssueRow defaultLocale={defaultLocale} issue={issue} key={issue.id} />
          ))}
        </div>
      )}
    </BoardCard>
  );
}
