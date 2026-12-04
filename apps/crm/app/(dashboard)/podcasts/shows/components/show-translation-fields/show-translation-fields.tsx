"use client";

import {
  PODCAST_SHOW_DESCRIPTION_MAX_LENGTH,
  PODCAST_SHOW_NAME_MAX_LENGTH,
  PODCAST_SHOW_SLUG_MAX_LENGTH,
} from "@ancla/contracts";
import { BoardInput, BoardTextarea } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { ShowField, ShowTranslationValues } from "../../types";

const DESCRIPTION_ROWS = 4;

const showTranslationFieldsPodcastsPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface ShowTranslationFieldsProps {
  /** Suffix of the field ids; unique per language. */
  locale: string;
  values: ShowTranslationValues;
  errors: Partial<Record<ShowField, string>>;
  disabled: boolean;
  onNameChange: (name: string) => void;
  onChange: (patch: Partial<ShowTranslationValues>) => void;
}

/** The fields of one language of a show. */
export function ShowTranslationFields({
  locale,
  values,
  errors,
  disabled,
  onNameChange,
  onChange,
}: ShowTranslationFieldsProps) {
  const descriptionOver = values.description.length > PODCAST_SHOW_DESCRIPTION_MAX_LENGTH;
  return (
    <>
      <BoardInput
        data-testid="show-name"
        disabled={disabled}
        error={errors.name}
        id={`show-name-${locale}`}
        label="Nombre"
        maxLength={PODCAST_SHOW_NAME_MAX_LENGTH}
        onChange={(event) => onNameChange(event.target.value)}
        value={values.name}
      />
      <BoardInput
        data-testid="show-slug"
        disabled={disabled}
        error={errors.slug}
        hint="La dirección del programa. Se genera desde el nombre; puedes cambiarla."
        id={`show-slug-${locale}`}
        label="Slug"
        maxLength={PODCAST_SHOW_SLUG_MAX_LENGTH}
        onChange={(event) => onChange({ slug: event.target.value, slugEdited: true })}
        value={values.slug}
      />
      <BoardTextarea
        data-testid="show-description"
        disabled={disabled}
        error={errors.description}
        id={`show-description-${locale}`}
        label="Descripción (opcional)"
        onChange={(event) => onChange({ description: event.target.value })}
        rows={DESCRIPTION_ROWS}
        value={values.description}
      />
      <span
        aria-live="polite"
        className={cn(
          showTranslationFieldsPodcastsPage.counter,
          descriptionOver && showTranslationFieldsPodcastsPage.counterOver,
        )}
      >
        {values.description.length}/{PODCAST_SHOW_DESCRIPTION_MAX_LENGTH}
      </span>
    </>
  );
}
