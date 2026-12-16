"use client";

import type { OpenQuestionDto, OpenQuestionListDto } from "@ancla/contracts";
import { PenLine, Sparkles } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormCard, BoardFormSections } from "@/components/dashboard/board/board-form";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import { useOpenQuestions } from "../../hooks/useOpenQuestions";
import {
  OPEN_QUESTION_TABLE_COLUMNS,
  OPEN_QUESTION_TABLE_HEADERS,
  OpenQuestionRow,
} from "../open-question-row";
import { OpenQuestionSheet } from "../open-question-sheet";

const devotionalOpenQuestionsChallengesPage = {
  toolbar: cn("flex flex-wrap items-center justify-between gap-3"),
  notice: cn("text-[13px] leading-normal text-[var(--tinta-suave)]"),
  buttons: cn("flex flex-wrap gap-2"),
  icon: cn("size-4"),
  empty: cn("py-4 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface DevotionalOpenQuestionsProps {
  devotionalId: string;
  list: OpenQuestionListDto;
  canEdit: boolean;
}

/**
 * The open questions of a day (plan 1.16): written answers graded by an AI against a reference the
 * pastoral writes. Only approved ones are served, and only to people at the hardest level.
 */
export function DevotionalOpenQuestions({
  devotionalId,
  list,
  canEdit,
}: DevotionalOpenQuestionsProps) {
  const control = useOpenQuestions(devotionalId);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<OpenQuestionDto | null>(null);

  const close = () => {
    setSheetOpen(false);
    setEditing(null);
  };

  return (
    <BoardFormCard
      subtitle="Preguntas de respuesta escrita para el nivel 3: valen 20 puntos y una IA las corrige contra la respuesta de referencia que escribas."
      title="Preguntas abiertas"
    >
      <BoardFormSections>
        <div className={devotionalOpenQuestionsChallengesPage.toolbar}>
          <span className={devotionalOpenQuestionsChallengesPage.notice}>
            {list.canPropose
              ? "Escribe la tuya o pide propuestas a la IA; las propuestas quedan por revisar hasta que las apruebes."
              : "Este día todavía no tiene el texto del devocional y su pasaje: guárdalos para pedir propuestas a la IA."}
          </span>
          {canEdit ? (
            <div className={devotionalOpenQuestionsChallengesPage.buttons}>
              <BoardButton
                data-testid="open-question-new"
                disabled={control.busy}
                onClick={() => setSheetOpen(true)}
                variant="outline"
              >
                <PenLine
                  aria-hidden="true"
                  className={devotionalOpenQuestionsChallengesPage.icon}
                />
                Escribir pregunta
              </BoardButton>
              <BoardButton
                data-testid="open-question-propose"
                disabled={control.busy || !list.canPropose}
                onClick={() => void control.propose()}
                variant="primary"
              >
                <Sparkles
                  aria-hidden="true"
                  className={devotionalOpenQuestionsChallengesPage.icon}
                />
                {control.busy ? "Trabajando…" : "Proponer con IA"}
              </BoardButton>
            </div>
          ) : null}
        </div>
        {list.questions.length === 0 ? (
          <p className={devotionalOpenQuestionsChallengesPage.empty}>
            Todavía no hay preguntas abiertas en este día.
          </p>
        ) : (
          <>
            <BoardTableHead
              columns={OPEN_QUESTION_TABLE_COLUMNS}
              labels={OPEN_QUESTION_TABLE_HEADERS}
            />
            <BoardTableList>
              {list.questions.map((question) => (
                <OpenQuestionRow
                  canEdit={canEdit}
                  disabled={control.busy}
                  key={question.id}
                  onApprove={() => void control.setStatus(question.id, "APPROVED")}
                  onDiscard={() => void control.setStatus(question.id, "DISCARDED")}
                  onEdit={() => {
                    setEditing(question);
                    setSheetOpen(true);
                  }}
                  question={question}
                />
              ))}
            </BoardTableList>
          </>
        )}
      </BoardFormSections>
      <OpenQuestionSheet
        busy={control.busy}
        onClose={close}
        onSave={(body) => (editing ? control.save(editing.id, body) : control.create(body))}
        open={sheetOpen}
        question={editing}
      />
    </BoardFormCard>
  );
}
