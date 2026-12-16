"use client";

import {
  OPEN_ANSWER_POINTS_BY_VERDICT,
  OPEN_VERDICTS,
  type OpenAnswerDto,
  type OpenVerdict,
} from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { StatusPill, type StatusPillTone } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { OPEN_VERDICT_LABELS, openVerdictLabel } from "../../utils/openVerdictLabel";

export const OPEN_ANSWER_TABLE_COLUMNS = "minmax(0,1fr) 150px 260px";
export const OPEN_ANSWER_TABLE_HEADERS = ["Respuesta", "Nota", "Corregir"];

const VERDICT_TONES: Record<OpenVerdict, StatusPillTone> = {
  ALIGNED: "green",
  PARTIAL: "gold",
  OFF: "ink",
};

const openAnswerRowOpenQuestionsPage = {
  text: cn("flex min-w-0 flex-col gap-1"),
  meta: cn("text-[12px] font-semibold text-[var(--tinta-apagada)]"),
  prompt: cn("font-semibold text-foreground"),
  answer: cn("whitespace-pre-wrap text-[13.5px] text-foreground"),
  reference: cn("text-[12.5px] text-[var(--tinta-suave)]"),
  feedback: cn("text-[12px] text-[var(--tinta-apagada)]"),
  actions: cn("flex flex-wrap gap-1.5"),
};

interface OpenAnswerRowProps {
  answer: OpenAnswerDto;
  canEdit: boolean;
  disabled: boolean;
  onReview: (verdict: OpenVerdict) => void;
}

/** One written answer: who wrote it, the reference to compare with, the AI's grade and the way to change it. */
export function OpenAnswerRow({ answer, canEdit, disabled, onReview }: OpenAnswerRowProps) {
  return (
    <BoardTableRow columns={OPEN_ANSWER_TABLE_COLUMNS} data-testid="open-answer-row">
      <div className={openAnswerRowOpenQuestionsPage.text}>
        <span className={openAnswerRowOpenQuestionsPage.meta}>
          {answer.day ? `Día ${answer.day} · ` : ""}
          {answer.participantLabel ?? "Anónimo"}
        </span>
        <span className={openAnswerRowOpenQuestionsPage.prompt}>{answer.prompt}</span>
        <span className={openAnswerRowOpenQuestionsPage.answer}>{answer.text}</span>
        <span className={openAnswerRowOpenQuestionsPage.reference}>
          Referencia: {answer.reference}
        </span>
        {answer.feedback ? (
          <span className={openAnswerRowOpenQuestionsPage.feedback}>
            Devolución: {answer.feedback}
          </span>
        ) : null}
      </div>
      <StatusPill tone={answer.verdict ? VERDICT_TONES[answer.verdict] : "rose"}>
        {openVerdictLabel(answer.verdict)}
        {answer.reviewed ? " · a mano" : ""}
      </StatusPill>
      {canEdit ? (
        <div className={openAnswerRowOpenQuestionsPage.actions}>
          {OPEN_VERDICTS.filter((verdict) => verdict !== answer.verdict).map((verdict) => (
            <BoardButton
              data-testid={`open-answer-${verdict.toLowerCase()}`}
              disabled={disabled}
              key={verdict}
              onClick={() => onReview(verdict)}
              size="sm"
              variant={verdict === "ALIGNED" ? "soft" : "outline"}
            >
              {OPEN_VERDICT_LABELS[verdict]} ({OPEN_ANSWER_POINTS_BY_VERDICT[verdict]})
            </BoardButton>
          ))}
        </div>
      ) : (
        <span />
      )}
    </BoardTableRow>
  );
}
