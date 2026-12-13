"use client";

import type {
  ChallengeQuestionBankDto,
  ChallengeQuestionDto,
  QuestionRepetitionLevelDto,
} from "@ancla/contracts";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormCard, BoardFormSections } from "@/components/dashboard/board/board-form";
import { BoardTabs } from "@/components/dashboard/board/board-tabs";
import { cn } from "@/lib/utils";
import { useQuestionBank } from "../../hooks/useQuestionBank";
import { LEVEL_NAMES } from "../../utils/questionLevels";
import { QuestionEditSheet } from "../question-edit-sheet";
import { QuestionLevelSection } from "../question-level-section";

const devotionalQuestionsChallengesPage = {
  toolbar: cn("flex flex-wrap items-center justify-between gap-3"),
  notice: cn("text-[13px] leading-normal text-[var(--tinta-suave)]"),
  icon: cn("size-4"),
};

interface DevotionalQuestionsProps {
  devotionalId: string;
  bank: ChallengeQuestionBankDto;
  canEdit: boolean;
  repetition: readonly QuestionRepetitionLevelDto[];
}

/**
 * The "Preguntas" tab of a day (plan 1.14): generate the bank with the AI, then review it level by
 * level. Only approved questions reach the participants.
 */
export function DevotionalQuestions({
  devotionalId,
  bank,
  canEdit,
  repetition,
}: DevotionalQuestionsProps) {
  const questions = useQuestionBank(devotionalId);
  const [levelValue, setLevelValue] = useState("1");
  const [editing, setEditing] = useState<ChallengeQuestionDto | null>(null);
  const level = bank.levels.find((item) => String(item.level) === levelValue) ?? bank.levels[0];

  return (
    <BoardFormCard
      subtitle="Un banco de preguntas por nivel, escritas solo con el pasaje y el devocional del día. Solo llegan a los participantes las que apruebes."
      title="Preguntas"
    >
      <BoardFormSections>
        <div className={devotionalQuestionsChallengesPage.toolbar}>
          <span className={devotionalQuestionsChallengesPage.notice}>
            {bank.canGenerate
              ? "Genera hasta 25 preguntas por nivel, o completa las que falten. El número de cada nivel son las preguntas por revisar."
              : "Este día todavía no tiene el texto del devocional y su pasaje: guárdalos para poder generar preguntas."}
            {bank.pendingRequests > 0
              ? ` Hay ${bank.pendingRequests} pedidos de la generación de la edición todavía en camino.`
              : ""}
          </span>
          {canEdit ? (
            <BoardButton
              data-testid="questions-generate"
              disabled={questions.busy || !bank.canGenerate}
              onClick={() => void questions.generate()}
              variant="primary"
            >
              <Sparkles aria-hidden="true" className={devotionalQuestionsChallengesPage.icon} />
              {questions.busy ? "Generando…" : "Generar con IA"}
            </BoardButton>
          ) : null}
        </div>
        <BoardTabs
          items={bank.levels.map((item) => ({
            value: String(item.level),
            label: LEVEL_NAMES[item.level],
            count: item.pending,
            invalid:
              item.belowMinimum ||
              repetition.some((rate) => rate.level === item.level && rate.aboveTarget),
          }))}
          label="Nivel de las preguntas"
          onValueChange={setLevelValue}
          value={levelValue}
        />
        {level ? (
          <QuestionLevelSection
            canEdit={canEdit}
            disabled={questions.busy}
            level={level}
            onApprove={(question) => void questions.setStatus(question.id, "APPROVED")}
            onApproveAll={() => void questions.approveLevel(level.level)}
            onDiscard={(question) => void questions.setStatus(question.id, "DISCARDED")}
            onEdit={setEditing}
            repetition={repetition.find((rate) => rate.level === level.level)}
          />
        ) : null}
      </BoardFormSections>
      <QuestionEditSheet
        busy={questions.busy}
        onClose={() => setEditing(null)}
        onSave={questions.save}
        question={editing}
      />
    </BoardFormCard>
  );
}
