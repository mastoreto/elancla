"use client";

import type { NewsletterIssueDto } from "@ancla/contracts";
import { Eye, Mail, RotateCw, Send, Trash2 } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { cn } from "@/lib/utils";
import { useIssueActions } from "../../hooks/useIssueActions";
import { usePreviewIssue } from "../../hooks/usePreviewIssue";
import type { IssueActionPlan } from "../../types";
import { DeleteIssueDialog } from "../delete-issue-dialog";
import { IssuePreviewDialog } from "../issue-preview-dialog";
import { SendIssueDialog } from "../send-issue-dialog";

const issueSavedActionsNewsletterPage = {
  icon: cn("size-4"),
};

interface IssueSavedActionsProps {
  issue: NewsletterIssueDto;
  plan: IssueActionPlan;
  /** The language the preview and the test send use. */
  locale: string;
  /** Whether that language has a stored text (a blank optional language does not). */
  localeSaved: boolean;
  /** The form is being saved: the other actions wait. */
  saving: boolean;
}

/** Actions of an issue that already exists: delete, preview, test send, send and resume. */
export function IssueSavedActions({
  issue,
  plan,
  locale,
  localeSaved,
  saving,
}: IssueSavedActionsProps) {
  const actions = useIssueActions(issue.id);
  const preview = usePreviewIssue(issue.id);
  const busy = saving || actions.busy || preview.busy;
  const off = (state: IssueActionPlan["save"]) => busy || state !== "enabled";
  const reviewOff = (state: IssueActionPlan["save"]) => off(state) || !localeSaved;

  return (
    <>
      {plan.remove === "hidden" ? null : (
        <DeleteIssueDialog
          onConfirm={() => void actions.remove()}
          trigger={
            <BoardButton data-testid="issue-delete" disabled={off(plan.remove)} variant="ghost">
              <Trash2 aria-hidden="true" className={issueSavedActionsNewsletterPage.icon} />
              Eliminar borrador
            </BoardButton>
          }
        />
      )}
      {plan.preview === "hidden" ? null : (
        <BoardButton
          data-testid="issue-preview"
          disabled={reviewOff(plan.preview)}
          onClick={() => void preview.open(locale)}
        >
          <Eye aria-hidden="true" className={issueSavedActionsNewsletterPage.icon} />
          Vista previa
        </BoardButton>
      )}
      {plan.test === "hidden" ? null : (
        <BoardButton
          data-testid="issue-test"
          disabled={reviewOff(plan.test)}
          onClick={() => void actions.sendTest(locale)}
        >
          <Mail aria-hidden="true" className={issueSavedActionsNewsletterPage.icon} />
          Enviar prueba
        </BoardButton>
      )}
      {plan.send === "hidden" ? null : (
        <SendIssueDialog
          onConfirm={() => void actions.send(issue.version)}
          recipients={issue.recipients.pending}
          trigger={
            <BoardButton data-testid="issue-send" disabled={off(plan.send)} variant="soft">
              <Send aria-hidden="true" className={issueSavedActionsNewsletterPage.icon} />
              Enviar
            </BoardButton>
          }
        />
      )}
      {plan.resume === "hidden" ? null : (
        <BoardButton
          data-testid="issue-resume"
          disabled={off(plan.resume)}
          onClick={() => void actions.send(issue.version)}
          variant="soft"
        >
          <RotateCw aria-hidden="true" className={issueSavedActionsNewsletterPage.icon} />
          Reanudar
        </BoardButton>
      )}
      <IssuePreviewDialog onClose={preview.close} preview={preview.preview} />
    </>
  );
}
