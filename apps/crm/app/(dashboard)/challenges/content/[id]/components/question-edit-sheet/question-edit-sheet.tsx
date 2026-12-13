"use client";

import type { ChallengeQuestionDto, UpdateChallengeQuestionBody } from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { cn } from "@/lib/utils";
import type { QuizQuestionValues } from "../../types";
import {
  questionFormError,
  toQuestionBody,
  toQuestionValues,
} from "../../utils/questionFormValues";
import { QuizQuestionFields } from "../quiz-question-fields";

const questionEditSheetChallengesPage = {
  form: cn("flex flex-col gap-4"),
  error: cn("text-xs font-semibold text-primary"),
  footer: cn("flex justify-end gap-2"),
};

interface QuestionEditFormProps {
  question: ChallengeQuestionDto;
  busy: boolean;
  onSave: (body: UpdateChallengeQuestionBody) => Promise<boolean>;
  onClose: () => void;
}

function QuestionEditForm({ question, busy, onSave, onClose }: QuestionEditFormProps) {
  const [values, setValues] = useState<QuizQuestionValues>(() => toQuestionValues(question));
  const [showError, setShowError] = useState(false);
  const error = questionFormError(values);

  async function submit(): Promise<void> {
    if (error) {
      setShowError(true);
      return;
    }
    if (await onSave(toQuestionBody(values))) onClose();
  }

  return (
    <div className={questionEditSheetChallengesPage.form}>
      <QuizQuestionFields
        disabled={busy}
        id={`question-edit-${question.id}`}
        number={1}
        onChange={setValues}
        question={values}
      />
      {showError && error ? (
        <p className={questionEditSheetChallengesPage.error} role="alert">
          {error}
        </p>
      ) : null}
      <div className={questionEditSheetChallengesPage.footer}>
        <BoardButton onClick={onClose} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton
          data-testid="question-save"
          disabled={busy}
          onClick={() => void submit()}
          variant="primary"
        >
          {busy ? "Guardando…" : "Guardar"}
        </BoardButton>
      </div>
    </div>
  );
}

interface QuestionEditSheetProps {
  /** The question being edited; `null` keeps the panel closed. */
  question: ChallengeQuestionDto | null;
  busy: boolean;
  onSave: (questionId: string, body: UpdateChallengeQuestionBody) => Promise<boolean>;
  onClose: () => void;
}

/** Side panel to edit the text of one question of the bank (the status does not change). */
export function QuestionEditSheet({ question, busy, onSave, onClose }: QuestionEditSheetProps) {
  return (
    <BoardFormSheet
      description="Si la editas, revisa que la explicación cite un versículo del pasaje."
      onClose={onClose}
      open={question !== null}
      title="Editar pregunta"
    >
      {question ? (
        <QuestionEditForm
          busy={busy}
          key={question.id}
          onClose={onClose}
          onSave={(body) => onSave(question.id, body)}
          question={question}
        />
      ) : null}
    </BoardFormSheet>
  );
}
