"use client";

import { type ChallengeDevotionalKind, DEVOTIONAL_QUIZ_MAX_QUESTIONS } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormCard, BoardFormSections } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { QuizQuestionValues } from "../../types";
import { emptyQuizQuestion } from "../../utils/devotionalQuizValues";
import { QuizQuestionFields } from "../quiz-question-fields";

const devotionalQuizCardChallengesPage = {
  empty: cn("text-sm text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
  icon: cn("size-4"),
};

interface DevotionalQuizCardProps {
  locale: string;
  kind: ChallengeDevotionalKind;
  questions: readonly QuizQuestionValues[];
  error: string | undefined;
  disabled: boolean;
  onChange: (questions: QuizQuestionValues[]) => void;
}

/**
 * The quiz of the devotional, in the language chosen in Contenido (D-62): optional after a
 * reading, the whole content of a quiz day.
 */
export function DevotionalQuizCard({
  locale,
  kind,
  questions,
  error,
  disabled,
  onChange,
}: DevotionalQuizCardProps) {
  const replace = (index: number, question: QuizQuestionValues) =>
    onChange(questions.map((current, at) => (at === index ? question : current)));

  return (
    <BoardFormCard
      subtitle={
        kind === "quiz"
          ? `Entre 2 y 4 preguntas, en ${locale.toUpperCase()}. Es el contenido de este día.`
          : `Entre 2 y 4 preguntas al final del devocional, en ${locale.toUpperCase()}. Es opcional y no da premios.`
      }
      title="Cuestionario"
    >
      <BoardFormSections>
        {questions.length === 0 ? (
          <p className={devotionalQuizCardChallengesPage.empty}>
            {kind === "quiz"
              ? "Agrega las preguntas del cuestionario."
              : "Este devocional no tiene cuestionario."}
          </p>
        ) : null}
        {questions.map((question, index) => (
          <QuizQuestionFields
            disabled={disabled}
            id={`devotional-quiz-${locale}-${question.key}`}
            key={question.key}
            number={index + 1}
            onChange={(next) => replace(index, next)}
            onRemove={() => onChange(questions.filter((_, at) => at !== index))}
            question={question}
          />
        ))}
        {error ? (
          <p className={devotionalQuizCardChallengesPage.error} role="alert">
            {error}
          </p>
        ) : null}
        {disabled || questions.length >= DEVOTIONAL_QUIZ_MAX_QUESTIONS ? null : (
          <BoardButton
            data-testid="devotional-quiz-add"
            onClick={() => onChange([...questions, emptyQuizQuestion()])}
            size="sm"
            variant="soft"
          >
            <Plus aria-hidden="true" className={devotionalQuizCardChallengesPage.icon} />
            Agregar pregunta
          </BoardButton>
        )}
      </BoardFormSections>
    </BoardFormCard>
  );
}
