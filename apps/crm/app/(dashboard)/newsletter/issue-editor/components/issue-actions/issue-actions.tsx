"use client";

import type { NewsletterIssueDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormFooter } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { IssueActionPlan } from "../../types";
import { IssueSavedActions } from "../issue-saved-actions";

const LOCALE_NOT_SAVED_HINT =
  "Este idioma todavía no tiene texto guardado: elige otro para previsualizar o probar.";

const issueActionsNewsletterPage = {
  hint: cn("mt-4 text-right text-xs text-[var(--tinta-apagada)]"),
};

interface IssueActionsProps {
  /** `null` while the issue has not been created. */
  issue: NewsletterIssueDto | null;
  plan: IssueActionPlan;
  activeLocale: string;
  saving: boolean;
  listPath: string;
  onSave: () => void;
}

/** The footer of the editor: back, the actions of a saved issue and save. */
export function IssueActions({
  issue,
  plan,
  activeLocale,
  saving,
  listPath,
  onSave,
}: IssueActionsProps) {
  const localeSaved = issue === null || Boolean(issue.translations[activeLocale]);
  const hint =
    plan.hint ?? (!localeSaved && plan.preview !== "hidden" ? LOCALE_NOT_SAVED_HINT : null);
  return (
    <>
      {hint ? <p className={issueActionsNewsletterPage.hint}>{hint}</p> : null}
      <BoardFormFooter>
        <BoardButton href={listPath} variant="ghost">
          Volver
        </BoardButton>
        {issue ? (
          <IssueSavedActions
            issue={issue}
            locale={activeLocale}
            localeSaved={localeSaved}
            plan={plan}
            saving={saving}
          />
        ) : null}
        {plan.save === "hidden" ? null : (
          <BoardButton
            data-testid="issue-save"
            disabled={saving || plan.save === "disabled"}
            onClick={onSave}
            variant="primary"
          >
            {saving ? "Guardando…" : "Guardar"}
          </BoardButton>
        )}
      </BoardFormFooter>
    </>
  );
}
