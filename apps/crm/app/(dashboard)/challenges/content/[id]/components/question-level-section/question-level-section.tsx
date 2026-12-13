"use client";

import {
  type ChallengeQuestionDto,
  type ChallengeQuestionLevelDto,
  QUESTION_BANK_MIN_APPROVED_PER_LEVEL,
  type QuestionRepetitionLevelDto,
} from "@ancla/contracts";
import { CheckCheck } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import {
  approvedCounterLabel,
  LEVEL_HINTS,
  LEVEL_NAMES,
  REPETITION_WARNING,
  repetitionLabel,
} from "../../utils/questionLevels";
import { QUESTION_TABLE_COLUMNS, QUESTION_TABLE_HEADERS, QuestionRow } from "../question-row";

const questionLevelSectionChallengesPage = {
  container: cn("flex flex-col gap-3"),
  header: cn("flex flex-wrap items-center justify-between gap-3"),
  titles: cn("flex min-w-0 flex-col gap-0.5"),
  title: cn("text-[15px] font-bold"),
  hint: cn("text-[13px] text-[var(--tinta-apagada)]"),
  tools: cn("flex flex-wrap items-center gap-2"),
  warning: cn(
    "rounded-2xl bg-[var(--granada-50)] px-4 py-3 text-[13px] leading-normal text-primary",
  ),
  icon: cn("size-4"),
  bubbleIcon: cn("size-6"),
  empty: cn("py-4 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface QuestionLevelSectionProps {
  level: ChallengeQuestionLevelDto;
  canEdit: boolean;
  disabled: boolean;
  onApprove: (question: ChallengeQuestionDto) => void;
  onDiscard: (question: ChallengeQuestionDto) => void;
  onEdit: (question: ChallengeQuestionDto) => void;
  onApproveAll: () => void;
  /** The real repetition of the level; absent while nobody was served it. */
  repetition: QuestionRepetitionLevelDto | undefined;
}

/** The questions of one level: approved counter with its warning, "Aprobar todas" and the table. */
export function QuestionLevelSection({
  level,
  canEdit,
  disabled,
  onApprove,
  onDiscard,
  onEdit,
  onApproveAll,
  repetition,
}: QuestionLevelSectionProps) {
  return (
    <section
      aria-label={LEVEL_NAMES[level.level]}
      className={questionLevelSectionChallengesPage.container}
      data-testid={`question-level-${level.level}`}
    >
      <div className={questionLevelSectionChallengesPage.header}>
        <div className={questionLevelSectionChallengesPage.titles}>
          <h3 className={questionLevelSectionChallengesPage.title}>{LEVEL_NAMES[level.level]}</h3>
          <span className={questionLevelSectionChallengesPage.hint}>
            {LEVEL_HINTS[level.level]}
          </span>
        </div>
        <div className={questionLevelSectionChallengesPage.tools}>
          <StatusPill
            data-testid="question-approved-counter"
            tone={level.belowMinimum ? "rose" : "green"}
          >
            {approvedCounterLabel(level.approved)}
          </StatusPill>
          <StatusPill
            data-testid="question-repetition"
            tone={repetition?.aboveTarget ? "rose" : "ink"}
          >
            {repetitionLabel(repetition)}
          </StatusPill>
          {canEdit && level.pending > 0 ? (
            <BoardConfirmDialog
              confirmIcon={
                <CheckCheck
                  aria-hidden="true"
                  className={questionLevelSectionChallengesPage.icon}
                />
              }
              confirmLabel="Aprobar todas"
              description={`Las ${level.pending} preguntas por revisar de este nivel quedan aprobadas y pueden llegar a los participantes. ¿Revisaste su texto y la respuesta correcta?`}
              icon={
                <CheckCheck
                  aria-hidden="true"
                  className={questionLevelSectionChallengesPage.bubbleIcon}
                />
              }
              onConfirm={onApproveAll}
              title="Aprobar las preguntas del nivel"
              trigger={
                <BoardButton
                  data-testid={`question-approve-all-${level.level}`}
                  disabled={disabled}
                  size="sm"
                  variant="soft"
                >
                  Aprobar todas ({level.pending})
                </BoardButton>
              }
            />
          ) : null}
        </div>
      </div>
      {level.belowMinimum ? (
        <p className={questionLevelSectionChallengesPage.warning} role="status">
          Hay menos de {QUESTION_BANK_MIN_APPROVED_PER_LEVEL} preguntas aprobadas en este nivel: dos
          personas compartirían más del 30 % de su cuestionario.
        </p>
      ) : null}
      {repetition?.aboveTarget ? (
        <p
          className={questionLevelSectionChallengesPage.warning}
          data-testid="question-repetition-warning"
          role="status"
        >
          {REPETITION_WARNING}
        </p>
      ) : null}
      {level.questions.length === 0 ? (
        <p className={questionLevelSectionChallengesPage.empty}>Todavía no hay preguntas.</p>
      ) : (
        <>
          <BoardTableHead columns={QUESTION_TABLE_COLUMNS} labels={QUESTION_TABLE_HEADERS} />
          <BoardTableList>
            {level.questions.map((question) => (
              <QuestionRow
                canEdit={canEdit}
                disabled={disabled}
                key={question.id}
                onApprove={() => onApprove(question)}
                onDiscard={() => onDiscard(question)}
                onEdit={() => onEdit(question)}
                question={question}
              />
            ))}
          </BoardTableList>
        </>
      )}
    </section>
  );
}
