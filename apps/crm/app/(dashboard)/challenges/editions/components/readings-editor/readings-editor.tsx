"use client";

import { CHALLENGE_READINGS_MAX_COUNT } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { PassageRow, validatePassage } from "@/components/content/passage-row";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormRow, BoardInput } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { ReadingValues } from "../../types";
import { emptyReading } from "../../utils/editionFormValues";

const readingsEditorChallengesPage = {
  container: cn("flex flex-col gap-3"),
  reading: cn("flex flex-col gap-2"),
  error: cn("text-[13px] text-primary"),
  icon: cn("size-4"),
};

interface ReadingsEditorProps {
  readings: readonly ReadingValues[];
  disabled: boolean;
  showErrors: boolean;
  error?: string;
  onChange: (readings: ReadingValues[]) => void;
}

/** The books (or parts of them) the edition reads, each with the days it covers. */
export function ReadingsEditor({
  readings,
  disabled,
  showErrors,
  error,
  onChange,
}: ReadingsEditorProps) {
  const update = (key: string, patch: Partial<ReadingValues>) =>
    onChange(readings.map((reading) => (reading.key === key ? { ...reading, ...patch } : reading)));

  return (
    <div className={readingsEditorChallengesPage.container}>
      {readings.map((reading, index) => (
        <div className={readingsEditorChallengesPage.reading} key={reading.key}>
          <PassageRow
            disabled={disabled}
            errors={showErrors ? validatePassage(reading.passage) : {}}
            onChange={(patch) => update(reading.key, { passage: { ...reading.passage, ...patch } })}
            onRemove={() => onChange(readings.filter((other) => other.key !== reading.key))}
            passage={reading.passage}
            position={index + 1}
          />
          <BoardFormRow>
            <BoardInput
              disabled={disabled}
              id={`${reading.key}-starts`}
              label="Desde el día"
              onChange={(event) => update(reading.key, { startsOn: event.target.value })}
              type="date"
              value={reading.startsOn}
            />
            <BoardInput
              disabled={disabled}
              id={`${reading.key}-ends`}
              label="Hasta el día"
              onChange={(event) => update(reading.key, { endsOn: event.target.value })}
              type="date"
              value={reading.endsOn}
            />
          </BoardFormRow>
        </div>
      ))}
      {showErrors && error ? <p className={readingsEditorChallengesPage.error}>{error}</p> : null}
      {disabled || readings.length >= CHALLENGE_READINGS_MAX_COUNT ? null : (
        <BoardButton
          data-testid="challenge-reading-add"
          onClick={() => onChange([...readings, emptyReading()])}
          size="sm"
          variant="soft"
        >
          <Plus aria-hidden="true" className={readingsEditorChallengesPage.icon} />
          Agregar lectura
        </BoardButton>
      )}
    </div>
  );
}
