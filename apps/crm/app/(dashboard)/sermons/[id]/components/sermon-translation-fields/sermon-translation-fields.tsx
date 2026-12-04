"use client";

import {
  SERMON_SLUG_MAX_LENGTH,
  SERMON_SUMMARY_MAX_LENGTH,
  SERMON_TITLE_MAX_LENGTH,
} from "@ancla/contracts";
import {
  BoardFormDivider,
  BoardFormSection,
  BoardInput,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { SermonTranslationField, SermonTranslationValues } from "../../types";
import { SermonRichTextField } from "../sermon-rich-text-field";
import { SermonSeoFields } from "../sermon-seo-fields";

const SUMMARY_ROWS = 3;

const sermonTranslationFieldsSermonsPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface SermonTranslationFieldsProps {
  /** Suffix of the field ids; unique per language. */
  locale: string;
  values: SermonTranslationValues;
  errors: Partial<Record<SermonTranslationField, string>>;
  disabled: boolean;
  /** The slug of a language already published is part of its URL and cannot change. */
  slugLocked: boolean;
  onTitleChange: (title: string) => void;
  onChange: (patch: Partial<SermonTranslationValues>) => void;
}

/** The fields of one language of a sermon. */
export function SermonTranslationFields({
  locale,
  values,
  errors,
  disabled,
  slugLocked,
  onTitleChange,
  onChange,
}: SermonTranslationFieldsProps) {
  const summaryOver = values.summary.length > SERMON_SUMMARY_MAX_LENGTH;
  return (
    <>
      <BoardFormSection>
        <BoardInput
          data-testid="sermon-title"
          disabled={disabled}
          error={errors.title}
          id={`sermon-title-${locale}`}
          label="Título"
          maxLength={SERMON_TITLE_MAX_LENGTH}
          onChange={(event) => onTitleChange(event.target.value)}
          value={values.title}
        />
        <BoardInput
          data-testid="sermon-slug"
          disabled={disabled || slugLocked}
          error={errors.slug}
          hint={
            slugLocked
              ? "Este idioma ya está publicado: su slug es parte de la dirección y no puede cambiar."
              : "La dirección del sermón. Se genera desde el título; puedes cambiarla hasta publicarlo."
          }
          id={`sermon-slug-${locale}`}
          label="Slug"
          maxLength={SERMON_SLUG_MAX_LENGTH}
          onChange={(event) => onChange({ slug: event.target.value, slugEdited: true })}
          value={values.slug}
        />
        <BoardTextarea
          data-testid="sermon-summary"
          disabled={disabled}
          error={errors.summary}
          id={`sermon-summary-${locale}`}
          label="Resumen"
          onChange={(event) => onChange({ summary: event.target.value })}
          rows={SUMMARY_ROWS}
          value={values.summary}
        />
        <span
          aria-live="polite"
          className={cn(
            sermonTranslationFieldsSermonsPage.counter,
            summaryOver && sermonTranslationFieldsSermonsPage.counterOver,
          )}
        >
          {values.summary.length}/{SERMON_SUMMARY_MAX_LENGTH}
        </span>
        <BoardInput
          data-testid="sermon-tags"
          disabled={disabled}
          error={errors.tags}
          hint="Separadas por comas."
          id={`sermon-tags-${locale}`}
          label="Etiquetas (opcional)"
          onChange={(event) => onChange({ tagsText: event.target.value })}
          value={values.tagsText}
        />
        <SermonRichTextField
          disabled={disabled}
          error={errors.preacherNotes}
          label="Comentarios del predicador"
          onChange={(preacherNotes) => onChange({ preacherNotes })}
          testId="sermon-notes"
          value={values.preacherNotes}
        />
        <SermonRichTextField
          disabled={disabled}
          error={errors.outline}
          label="Bosquejo"
          onChange={(outline) => onChange({ outline })}
          testId="sermon-outline"
          value={values.outline}
        />
      </BoardFormSection>
      <BoardFormDivider />
      <BoardFormSection>
        <SermonSeoFields
          disabled={disabled}
          errors={errors}
          locale={locale}
          onChange={onChange}
          values={values}
        />
      </BoardFormSection>
    </>
  );
}
