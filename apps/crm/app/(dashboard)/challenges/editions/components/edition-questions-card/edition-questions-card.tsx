"use client";

import { type EditionQuestionsDto, QUESTION_BANK_MIN_APPROVED_PER_LEVEL } from "@ancla/contracts";
import { RefreshCw, Sparkles } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardFormCard, BoardFormSections } from "@/components/dashboard/board/board-form";
import {
  BoardTableHead,
  BoardTableList,
  BoardTableRow,
} from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { useEditionQuestions } from "../../hooks/useEditionQuestions";
import { batchStatusLabel } from "../../utils/batchStatusLabel";
import { daysNeedingAttention, skipReasonLabel } from "../../utils/questionSkipReasons";

const DAYS_COLUMNS = "56px minmax(0,1fr) repeat(3, 110px)";
const DAYS_HEADERS = ["Día", "Título", "Nivel 1", "Nivel 2", "Nivel 3"];

const editionQuestionsCardChallengesPage = {
  toolbar: cn("flex flex-wrap items-center justify-end gap-2"),
  icon: cn("size-4"),
  bubbleIcon: cn("size-6"),
  batches: cn("m-0 flex list-none flex-col gap-2 p-0 text-[13.5px]"),
  batch: cn("flex flex-wrap items-center gap-2"),
  warning: cn("rounded-2xl bg-[var(--oro-50)] px-4 py-3 text-[13px] leading-normal"),
  warningList: cn("m-0 mt-1.5 list-disc pl-5"),
  muted: cn("text-sm text-[var(--tinta-apagada)]"),
  count: cn("flex flex-wrap items-center gap-1.5"),
  link: cn("font-semibold text-primary underline-offset-2 hover:underline"),
};

interface EditionQuestionsCardProps {
  editionId: string;
  questions: EditionQuestionsDto;
  canEdit: boolean;
}

/**
 * The question bank of the whole edition (plan 1.14): queue the generation as one batch, follow it
 * and see, per day and level, how many questions are approved.
 */
export function EditionQuestionsCard({ editionId, questions, canEdit }: EditionQuestionsCardProps) {
  const queue = useEditionQuestions(editionId);
  const attention = daysNeedingAttention(queue.skipped ?? []);

  return (
    <BoardFormCard
      subtitle="Genera de una vez el banco de preguntas de todos los días con devocional. Los resultados llegan en hasta 24 horas y quedan por revisar en cada día."
      title="Preguntas de la edición"
    >
      <BoardFormSections>
        {canEdit ? (
          <div className={editionQuestionsCardChallengesPage.toolbar}>
            <BoardButton
              data-testid="edition-questions-refresh"
              disabled={queue.busy}
              onClick={() => void queue.refresh()}
              variant="outline"
            >
              <RefreshCw aria-hidden="true" className={editionQuestionsCardChallengesPage.icon} />
              Actualizar
            </BoardButton>
            <BoardConfirmDialog
              confirmIcon={
                <Sparkles aria-hidden="true" className={editionQuestionsCardChallengesPage.icon} />
              }
              confirmLabel="Generar"
              description="Se piden a la IA las preguntas de cada día que todavía no tiene su banco completo. Los días sin texto de devocional se saltean. Tarda hasta 24 horas."
              icon={
                <Sparkles
                  aria-hidden="true"
                  className={editionQuestionsCardChallengesPage.bubbleIcon}
                />
              }
              onConfirm={() => void queue.generate()}
              title="Generar preguntas de la edición"
              trigger={
                <BoardButton
                  data-testid="edition-questions-generate"
                  disabled={queue.busy}
                  variant="primary"
                >
                  <Sparkles
                    aria-hidden="true"
                    className={editionQuestionsCardChallengesPage.icon}
                  />
                  Generar preguntas de la edición
                </BoardButton>
              }
            />
          </div>
        ) : null}
        {queue.skipped && queue.skipped.length > 0 ? (
          <div
            className={editionQuestionsCardChallengesPage.warning}
            data-testid="edition-questions-skipped"
            role="status"
          >
            {attention.length > 0
              ? "Estos días no se pudieron pedir: completa su devocional y vuelve a generar."
              : "Días que no hacía falta pedir:"}
            <ul className={editionQuestionsCardChallengesPage.warningList}>
              {queue.skipped.map((day) => (
                <li key={day.devotionalId}>
                  Día {day.day ?? "?"}
                  {day.title ? ` · ${day.title}` : ""}: {skipReasonLabel(day.reason)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {questions.batches.length > 0 ? (
          <ul
            className={editionQuestionsCardChallengesPage.batches}
            data-testid="edition-questions-batches"
          >
            {questions.batches.map((batch) => (
              <li className={editionQuestionsCardChallengesPage.batch} key={batch.id}>
                <StatusPill
                  tone={
                    batch.status === "COMPLETED"
                      ? "green"
                      : batch.status === "FAILED"
                        ? "rose"
                        : "gold"
                  }
                >
                  {new Date(batch.createdAt).toLocaleString("es-UY")}
                </StatusPill>
                {batchStatusLabel(batch)}
              </li>
            ))}
          </ul>
        ) : (
          <p className={editionQuestionsCardChallengesPage.muted}>
            Todavía no se pidió ningún lote.
          </p>
        )}
        {questions.days.length > 0 ? (
          <>
            <BoardTableHead columns={DAYS_COLUMNS} labels={DAYS_HEADERS} />
            <BoardTableList>
              {questions.days.map((day) => (
                <BoardTableRow columns={DAYS_COLUMNS} key={day.devotionalId}>
                  <span>{day.day ?? "—"}</span>
                  <a
                    className={editionQuestionsCardChallengesPage.link}
                    href={`${getChurchRoutePath("challenges", "content")}/${day.devotionalId}`}
                  >
                    {day.title ?? "Sin título"}
                  </a>
                  {day.approved.map((approved, index) => (
                    <span
                      className={editionQuestionsCardChallengesPage.count}
                      key={`level-${index + 1}`}
                    >
                      <StatusPill
                        tone={approved >= QUESTION_BANK_MIN_APPROVED_PER_LEVEL ? "green" : "rose"}
                      >
                        {approved}
                      </StatusPill>
                      {(day.pending[index] ?? 0) > 0 ? `+${day.pending[index]} por revisar` : null}
                    </span>
                  ))}
                </BoardTableRow>
              ))}
            </BoardTableList>
          </>
        ) : null}
      </BoardFormSections>
    </BoardFormCard>
  );
}
