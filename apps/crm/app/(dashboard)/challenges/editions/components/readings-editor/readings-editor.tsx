"use client";

import { CHALLENGE_READINGS_MAX_COUNT } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { PassageRow, validatePassage } from "@/components/content/passage-row";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormRow,
  BoardSelect,
  boardFormStyles,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { ReadingValues } from "../../types";
import { challengeDayOptions, readingSpanText } from "../../utils/challengeDayOptions";
import { emptyReading } from "../../utils/editionFormValues";

const readingsEditorChallengesPage = {
  container: cn("flex flex-col gap-3"),
  reading: cn("flex flex-col gap-2"),
  error: cn("text-[13px] text-primary"),
  icon: cn("size-4"),
};

interface ReadingsEditorProps {
  readings: readonly ReadingValues[];
  /** The edition's own dates: the readings are picked among its days. */
  editionStartsOn: string;
  editionEndsOn: string;
  disabled: boolean;
  showErrors: boolean;
  error?: string;
  onChange: (readings: ReadingValues[]) => void;
}

/** The books (or parts of them) the edition reads, each with the days it covers. */
export function ReadingsEditor({
  readings,
  editionStartsOn,
  editionEndsOn,
  disabled,
  showErrors,
  error,
  onChange,
}: ReadingsEditorProps) {
  const days = challengeDayOptions(editionStartsOn, editionEndsOn);
  const noDays = days.length === 0;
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
            <BoardSelect
              disabled={disabled || noDays}
              id={`${reading.key}-starts`}
              label="Desde el día"
              onValueChange={(startsOn) =>
                update(reading.key, {
                  startsOn,
                  endsOn:
                    reading.endsOn !== "" && reading.endsOn < startsOn ? startsOn : reading.endsOn,
                })
              }
              options={days}
              placeholder="Elige el día"
              value={reading.startsOn}
            />
            <BoardSelect
              disabled={disabled || noDays}
              id={`${reading.key}-ends`}
              label="Hasta el día"
              onValueChange={(endsOn) => update(reading.key, { endsOn })}
              options={days.filter((day) => day.value >= reading.startsOn)}
              placeholder="Elige el día"
              value={reading.endsOn}
            />
          </BoardFormRow>
          <p className={boardFormStyles.hint}>
            {noDays
              ? "Elige primero las fechas de la edición en la pestaña General."
              : readingSpanText(reading.startsOn, reading.endsOn)}
          </p>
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
