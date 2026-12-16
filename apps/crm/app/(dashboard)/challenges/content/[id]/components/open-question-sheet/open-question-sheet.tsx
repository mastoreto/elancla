"use client";

import {
  OPEN_QUESTION_PROMPT_MAX_LENGTH,
  OPEN_QUESTION_REFERENCE_MAX_LENGTH,
  type OpenQuestionContent,
  type OpenQuestionDto,
} from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardTextarea } from "@/components/dashboard/board/board-form";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { cn } from "@/lib/utils";

const PROMPT_ROWS = 3;
const REFERENCE_ROWS = 7;

const openQuestionSheetChallengesPage = {
  form: cn("flex flex-col gap-4"),
  error: cn("text-xs font-semibold text-primary"),
  footer: cn("flex justify-end gap-2"),
};

interface OpenQuestionFormProps {
  question: OpenQuestionDto | null;
  busy: boolean;
  onSave: (body: OpenQuestionContent) => Promise<boolean>;
  onClose: () => void;
}

function OpenQuestionForm({ question, busy, onSave, onClose }: OpenQuestionFormProps) {
  const [prompt, setPrompt] = useState(question?.prompt ?? "");
  const [reference, setReference] = useState(question?.reference ?? "");
  const [showError, setShowError] = useState(false);
  const incomplete = prompt.trim() === "" || reference.trim() === "";

  async function submit(): Promise<void> {
    if (incomplete) {
      setShowError(true);
      return;
    }
    if (await onSave({ prompt: prompt.trim(), reference: reference.trim() })) onClose();
  }

  return (
    <div className={openQuestionSheetChallengesPage.form}>
      <BoardTextarea
        disabled={busy}
        hint="Se lee en la app y el sitio. Que se pueda responder en una o dos frases."
        id="open-question-prompt"
        label="Pregunta"
        maxLength={OPEN_QUESTION_PROMPT_MAX_LENGTH}
        onChange={(event) => setPrompt(event.target.value)}
        rows={PROMPT_ROWS}
        value={prompt}
      />
      <BoardTextarea
        disabled={busy}
        hint="Lo que respondería un pastor, con el versículo en que se apoya. La IA compara con esto y nunca se muestra a los participantes."
        id="open-question-reference"
        label="Respuesta de referencia"
        maxLength={OPEN_QUESTION_REFERENCE_MAX_LENGTH}
        onChange={(event) => setReference(event.target.value)}
        rows={REFERENCE_ROWS}
        value={reference}
      />
      {showError && incomplete ? (
        <p className={openQuestionSheetChallengesPage.error} role="alert">
          La pregunta y su respuesta de referencia son obligatorias.
        </p>
      ) : null}
      <div className={openQuestionSheetChallengesPage.footer}>
        <BoardButton onClick={onClose} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton
          data-testid="open-question-save"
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

interface OpenQuestionSheetProps {
  /** Whether the panel is open; with a `question` it edits it, without one it writes a new one. */
  open: boolean;
  question: OpenQuestionDto | null;
  busy: boolean;
  onSave: (body: OpenQuestionContent) => Promise<boolean>;
  onClose: () => void;
}

/** Side panel to write or edit an open question and its reference answer. */
export function OpenQuestionSheet({
  open,
  question,
  busy,
  onSave,
  onClose,
}: OpenQuestionSheetProps) {
  return (
    <BoardFormSheet
      description="La respuesta de referencia es el marco con el que la IA corrige: escríbela como la daría un pastor."
      onClose={onClose}
      open={open}
      title={question ? "Editar pregunta abierta" : "Nueva pregunta abierta"}
    >
      {open ? (
        <OpenQuestionForm
          busy={busy}
          key={question?.id ?? "new"}
          onClose={onClose}
          onSave={onSave}
          question={question}
        />
      ) : null}
    </BoardFormSheet>
  );
}
