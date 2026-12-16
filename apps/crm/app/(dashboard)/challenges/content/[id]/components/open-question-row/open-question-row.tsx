"use client";

import type { OpenQuestionDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { StatusPill, type StatusPillTone } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";

export const OPEN_QUESTION_TABLE_COLUMNS = "minmax(0,1fr) 90px 120px 230px";
export const OPEN_QUESTION_TABLE_HEADERS = [
  "Pregunta y referencia",
  "Origen",
  "Estado",
  "Acciones",
];

const STATUS_PILLS: Record<OpenQuestionDto["status"], { label: string; tone: StatusPillTone }> = {
  PENDING: { label: "Por revisar", tone: "gold" },
  APPROVED: { label: "Aprobada", tone: "green" },
  DISCARDED: { label: "Descartada", tone: "ink" },
};

const openQuestionRowChallengesPage = {
  text: cn("flex min-w-0 flex-col gap-1"),
  prompt: cn("font-semibold text-foreground"),
  reference: cn("text-[12.5px] leading-normal text-[var(--tinta-suave)]"),
  served: cn("text-[12px] text-[var(--tinta-apagada)]"),
  actions: cn("flex flex-wrap gap-1.5"),
};

interface OpenQuestionRowProps {
  question: OpenQuestionDto;
  canEdit: boolean;
  disabled: boolean;
  onApprove: () => void;
  onDiscard: () => void;
  onEdit: () => void;
}

/** One open question: its text and the reference answer the AI compares with, origin, status and review actions. */
export function OpenQuestionRow({
  question,
  canEdit,
  disabled,
  onApprove,
  onDiscard,
  onEdit,
}: OpenQuestionRowProps) {
  const status = STATUS_PILLS[question.status];
  return (
    <BoardTableRow columns={OPEN_QUESTION_TABLE_COLUMNS} data-testid="open-question-row">
      <div className={openQuestionRowChallengesPage.text}>
        <span className={openQuestionRowChallengesPage.prompt}>{question.prompt}</span>
        <span className={openQuestionRowChallengesPage.reference}>
          Referencia: {question.reference}
        </span>
        <span className={openQuestionRowChallengesPage.served}>
          Servida {question.timesServed} {question.timesServed === 1 ? "vez" : "veces"}
        </span>
      </div>
      <span>{question.source === "AI" ? "IA" : "Autor"}</span>
      <StatusPill tone={status.tone}>{status.label}</StatusPill>
      {canEdit ? (
        <div className={openQuestionRowChallengesPage.actions}>
          {question.status === "APPROVED" ? null : (
            <BoardButton
              data-testid="open-question-approve"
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
              data-testid="open-question-discard"
              disabled={disabled}
              onClick={onDiscard}
              size="sm"
              variant="ghost"
            >
              Descartar
            </BoardButton>
          )}
          <BoardButton
            data-testid="open-question-edit"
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
