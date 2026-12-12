"use client";

import {
  DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_MAX_OPTIONS,
  DEVOTIONAL_QUIZ_MIN_OPTIONS,
  DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH,
  DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH,
} from "@ancla/contracts";
import { Plus, Trash2, X } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput, BoardTextarea } from "@/components/dashboard/board/board-form";
import { RowIconButton } from "@/components/dashboard/board/row-icon-button";
import { cn } from "@/lib/utils";
import type { QuizQuestionValues } from "../../types";

const EXPLANATION_ROWS = 2;

const quizQuestionFieldsChallengesPage = {
  container: cn("flex flex-col gap-3 rounded-2xl border border-border p-4"),
  header: cn("flex w-full items-center justify-between gap-3"),
  number: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  options: cn("flex flex-col gap-2"),
  optionsLabel: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  option: cn("flex items-end gap-3"),
  correct: cn("flex h-12 shrink-0 items-center gap-1.5 text-[12.5px] text-[var(--tinta-apagada)]"),
  radio: cn("size-4 accent-primary"),
  optionInput: cn("min-w-0 flex-1"),
  icon: cn("size-4"),
};

/** The right answer keeps pointing at the same option; if that one goes, the first is marked. */
function correctIndexAfterRemoving(correctIndex: number, removed: number): number {
  if (correctIndex === removed) return 0;
  return correctIndex > removed ? correctIndex - 1 : correctIndex;
}

interface QuizQuestionFieldsProps {
  /** Unique per page: prefix of the input ids and the radio group name. */
  id: string;
  number: number;
  question: QuizQuestionValues;
  disabled: boolean;
  onChange: (question: QuizQuestionValues) => void;
  /** Without it the question cannot be removed (it is edited on its own, e.g. in the bank). */
  onRemove?: () => void;
}

/** One question: the prompt, 2 to 4 options with the right one marked, and an explanation. */
export function QuizQuestionFields({
  id,
  number,
  question,
  disabled,
  onChange,
  onRemove,
}: QuizQuestionFieldsProps) {
  const setOption = (index: number, text: string) =>
    onChange({
      ...question,
      options: question.options.map((option, at) => (at === index ? text : option)),
    });
  const removeOption = (index: number) =>
    onChange({
      ...question,
      options: question.options.filter((_, at) => at !== index),
      correctIndex: correctIndexAfterRemoving(question.correctIndex, index),
    });

  return (
    <fieldset className={quizQuestionFieldsChallengesPage.container} disabled={disabled}>
      {/* The legend must be the fieldset's first child to name the group. */}
      <legend className={quizQuestionFieldsChallengesPage.header}>
        <span className={quizQuestionFieldsChallengesPage.number}>Pregunta {number}</span>
        {disabled || !onRemove ? null : (
          <RowIconButton label={`Quitar la pregunta ${number}`} onClick={onRemove}>
            <Trash2 aria-hidden="true" className={quizQuestionFieldsChallengesPage.icon} />
          </RowIconButton>
        )}
      </legend>
      <BoardInput
        id={`${id}-prompt`}
        label="Pregunta"
        maxLength={DEVOTIONAL_QUIZ_PROMPT_MAX_LENGTH}
        onChange={(event) => onChange({ ...question, prompt: event.target.value })}
        value={question.prompt}
      />
      <div className={quizQuestionFieldsChallengesPage.options}>
        <span className={quizQuestionFieldsChallengesPage.optionsLabel}>
          Opciones (marca la correcta)
        </span>
        {question.options.map((option, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: options have no identity besides their position.
          <div className={quizQuestionFieldsChallengesPage.option} key={index}>
            <label className={quizQuestionFieldsChallengesPage.correct}>
              <input
                aria-label={`La opción ${index + 1} es la correcta`}
                checked={question.correctIndex === index}
                className={quizQuestionFieldsChallengesPage.radio}
                name={`${id}-correct`}
                onChange={() => onChange({ ...question, correctIndex: index })}
                type="radio"
              />
              Correcta
            </label>
            <div className={quizQuestionFieldsChallengesPage.optionInput}>
              <BoardInput
                id={`${id}-option-${index}`}
                label={`Opción ${index + 1}`}
                maxLength={DEVOTIONAL_QUIZ_OPTION_MAX_LENGTH}
                onChange={(event) => setOption(index, event.target.value)}
                value={option}
              />
            </div>
            {disabled || question.options.length <= DEVOTIONAL_QUIZ_MIN_OPTIONS ? null : (
              <RowIconButton
                label={`Quitar la opción ${index + 1}`}
                onClick={() => removeOption(index)}
              >
                <X aria-hidden="true" className={quizQuestionFieldsChallengesPage.icon} />
              </RowIconButton>
            )}
          </div>
        ))}
        {disabled || question.options.length >= DEVOTIONAL_QUIZ_MAX_OPTIONS ? null : (
          <BoardButton
            onClick={() => onChange({ ...question, options: [...question.options, ""] })}
            size="sm"
            variant="ghost"
          >
            <Plus aria-hidden="true" className={quizQuestionFieldsChallengesPage.icon} />
            Agregar opción
          </BoardButton>
        )}
      </div>
      <BoardTextarea
        hint="Se muestra después de responder."
        id={`${id}-explanation`}
        label="Explicación (opcional)"
        maxLength={DEVOTIONAL_QUIZ_EXPLANATION_MAX_LENGTH}
        onChange={(event) => onChange({ ...question, explanation: event.target.value })}
        rows={EXPLANATION_ROWS}
        value={question.explanation}
      />
    </fieldset>
  );
}
