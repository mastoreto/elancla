"use client";

import type { ChallengeQuestionDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { StatusPill, type StatusPillTone } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";

export const QUESTION_TABLE_COLUMNS = "minmax(0,1fr) 90px 120px 230px";
export const QUESTION_TABLE_HEADERS = ["Pregunta", "Origen", "Estado", "Acciones"];

const STATUS_PILLS: Record<
  ChallengeQuestionDto["status"],
  { label: string; tone: StatusPillTone }
> = {
  PENDING: { label: "Por revisar", tone: "gold" },
  APPROVED: { label: "Aprobada", tone: "green" },
  DISCARDED: { label: "Descartada", tone: "ink" },
};

const questionRowChallengesPage = {
  text: cn("flex min-w-0 flex-col gap-1"),
  prompt: cn("font-semibold text-foreground"),
  options: cn("m-0 list-none flex flex-col p-0 text-[12.5px] text-[var(--tinta-suave)]"),
  correct: cn("font-bold text-[var(--vida)]"),
  explanation: cn("text-[12px] text-[var(--tinta-apagada)]"),
  actions: cn("flex flex-wrap gap-1.5"),
};

interface QuestionRowProps {
  question: ChallengeQuestionDto;
  canEdit: boolean;
  disabled: boolean;
  onApprove: () => void;
  onDiscard: () => void;
  onEdit: () => void;
}

/** One question of the bank: its text with the right option marked, its origin and status, and the review actions. */
export function QuestionRow({
  question,
  canEdit,
  disabled,
  onApprove,
  onDiscard,
  onEdit,
}: QuestionRowProps) {
  const status = STATUS_PILLS[question.status];
  return (
    <BoardTableRow columns={QUESTION_TABLE_COLUMNS} data-testid="question-row">
      <div className={questionRowChallengesPage.text}>
        <span className={questionRowChallengesPage.prompt}>{question.prompt}</span>
        <ul className={questionRowChallengesPage.options}>
          {question.options.map((option, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: options have no identity besides their position.
            <li
              className={
                index === question.correctIndex ? questionRowChallengesPage.correct : undefined
              }
              key={index}
            >
              {index === question.correctIndex ? "✓ " : "· "}
              {option}
            </li>
          ))}
        </ul>
        {question.explanation ? (
          <span className={questionRowChallengesPage.explanation}>{question.explanation}</span>
        ) : null}
      </div>
      <span>{question.source === "AI" ? "IA" : "Autor"}</span>
      <StatusPill tone={status.tone}>{status.label}</StatusPill>
      {canEdit ? (
        <div className={questionRowChallengesPage.actions}>
          {question.status === "APPROVED" ? null : (
            <BoardButton
              data-testid="question-approve"
              disabled={disabled}
              onClick={onApprove}
              size="sm"
              variant="soft"
            >
              Aprobar
            </BoardButton>
          )}
          {question.status === "DISCARDED" ? null : (
            <BoardButton
              data-testid="question-discard"
              disabled={disabled}
              onClick={onDiscard}
              size="sm"
              variant="ghost"
            >
              Descartar
            </BoardButton>
          )}
          <BoardButton
            data-testid="question-edit"
            disabled={disabled}
            onClick={onEdit}
            size="sm"
            variant="outline"
          >
            Editar
          </BoardButton>
        </div>
      ) : (
        <span />
      )}
    </BoardTableRow>
  );
}
