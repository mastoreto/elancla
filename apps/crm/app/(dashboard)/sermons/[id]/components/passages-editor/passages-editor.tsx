"use client";

import { SERMON_PASSAGES_MAX_COUNT } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { cn } from "@/lib/utils";
import type { PassageErrors, PassageValues } from "../../types";
import { emptyPassage } from "../../utils/passageValues";
import { PassageRow } from "../passage-row";

const passagesEditorSermonsPage = {
  container: cn("flex flex-col gap-3"),
  legend: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
  icon: cn("size-4"),
};

interface PassagesEditorProps {
  passages: readonly PassageValues[];
  /** By `PassageValues.key`. */
  errors: Record<string, PassageErrors>;
  error?: string;
  disabled: boolean;
  onChange: (passages: PassageValues[]) => void;
}

/** Up to six passages the sermon preaches on, each with its book, chapter and verses. */
export function PassagesEditor({
  passages,
  errors,
  error,
  disabled,
  onChange,
}: PassagesEditorProps) {
  const update = (key: string, patch: Partial<PassageValues>) =>
    onChange(passages.map((passage) => (passage.key === key ? { ...passage, ...patch } : passage)));

  return (
    <div className={passagesEditorSermonsPage.container} data-testid="sermon-passages">
      <span className={passagesEditorSermonsPage.legend}>Pasajes bíblicos</span>
      {passages.map((passage, index) => (
        <PassageRow
          disabled={disabled}
          errors={errors[passage.key] ?? {}}
          key={passage.key}
          onChange={(patch) => update(passage.key, patch)}
          onRemove={() => onChange(passages.filter(({ key }) => key !== passage.key))}
          passage={passage}
          position={index + 1}
        />
      ))}
      {error ? <span className={passagesEditorSermonsPage.error}>{error}</span> : null}
      {disabled || passages.length >= SERMON_PASSAGES_MAX_COUNT ? null : (
        <BoardButton
          data-testid="sermon-passage-add"
          onClick={() => onChange([...passages, emptyPassage()])}
          size="sm"
          variant="outline"
        >
          <Plus aria-hidden="true" className={passagesEditorSermonsPage.icon} />
          Agregar pasaje
        </BoardButton>
      )}
      <span className={passagesEditorSermonsPage.hint}>
        Hasta {SERMON_PASSAGES_MAX_COUNT} pasajes. El capítulo tiene que existir en el libro.
      </span>
    </div>
  );
}
