"use client";

import {
  SERMON_SERIES_DESCRIPTION_MAX_LENGTH,
  SERMON_SERIES_TITLE_MAX_LENGTH,
  SERMON_SLUG_MAX_LENGTH,
} from "@ancla/contracts";
import { BoardInput, BoardTextarea } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { SeriesField, SeriesTranslationValues } from "../../types";

const DESCRIPTION_ROWS = 3;

const seriesTranslationFieldsSermonsPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface SeriesTranslationFieldsProps {
  /** Suffix of the field ids; unique per language. */
  locale: string;
  values: SeriesTranslationValues;
  errors: Partial<Record<SeriesField, string>>;
  disabled: boolean;
  onTitleChange: (title: string) => void;
  onChange: (patch: Partial<SeriesTranslationValues>) => void;
}

/** The fields of one language of a series. */
export function SeriesTranslationFields({
  locale,
  values,
  errors,
  disabled,
  onTitleChange,
  onChange,
}: SeriesTranslationFieldsProps) {
  const descriptionOver = values.description.length > SERMON_SERIES_DESCRIPTION_MAX_LENGTH;
  return (
    <>
      <BoardInput
        data-testid="series-title"
        disabled={disabled}
        error={errors.title}
        id={`series-title-${locale}`}
        label="Título"
        maxLength={SERMON_SERIES_TITLE_MAX_LENGTH}
        onChange={(event) => onTitleChange(event.target.value)}
        value={values.title}
      />
      <BoardInput
        data-testid="series-slug"
        disabled={disabled}
        error={errors.slug}
        hint="Se genera desde el título; puedes cambiarlo."
        id={`series-slug-${locale}`}
        label="Slug"
        maxLength={SERMON_SLUG_MAX_LENGTH}
        onChange={(event) => onChange({ slug: event.target.value, slugEdited: true })}
        value={values.slug}
      />
      <BoardTextarea
        data-testid="series-description"
        disabled={disabled}
        error={errors.description}
        id={`series-description-${locale}`}
        label="Descripción (opcional)"
        onChange={(event) => onChange({ description: event.target.value })}
        rows={DESCRIPTION_ROWS}
        value={values.description}
      />
      <span
        aria-live="polite"
        className={cn(
          seriesTranslationFieldsSermonsPage.counter,
          descriptionOver && seriesTranslationFieldsSermonsPage.counterOver,
        )}
      >
        {values.description.length}/{SERMON_SERIES_DESCRIPTION_MAX_LENGTH}
      </span>
      <BoardInput
        data-testid="series-tags"
        disabled={disabled}
        error={errors.tags}
        hint="Separadas por comas."
        id={`series-tags-${locale}`}
        label="Etiquetas (opcional)"
        onChange={(event) => onChange({ tagsText: event.target.value })}
        value={values.tagsText}
      />
    </>
  );
}
