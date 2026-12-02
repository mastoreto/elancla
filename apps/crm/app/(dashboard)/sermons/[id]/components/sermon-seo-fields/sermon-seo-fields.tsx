"use client";

import { SERMON_SEO_DESCRIPTION_MAX_LENGTH, SERMON_SEO_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { BoardInput, BoardTextarea } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { SermonTranslationField, SermonTranslationValues } from "../../types";

const SEO_DESCRIPTION_ROWS = 3;

const sermonSeoFieldsSermonsPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface SermonSeoFieldsProps {
  locale: string;
  values: Pick<SermonTranslationValues, "seoTitle" | "seoDescription">;
  errors: Partial<Record<SermonTranslationField, string>>;
  disabled: boolean;
  onChange: (patch: Partial<SermonTranslationValues>) => void;
}

/** The title and description search engines show for the sermon, in one language. */
export function SermonSeoFields({
  locale,
  values,
  errors,
  disabled,
  onChange,
}: SermonSeoFieldsProps) {
  const over = values.seoDescription.length > SERMON_SEO_DESCRIPTION_MAX_LENGTH;
  return (
    <>
      <BoardInput
        data-testid="sermon-seo-title"
        disabled={disabled}
        error={errors.seoTitle}
        id={`sermon-seo-title-${locale}`}
        label="Título SEO (opcional)"
        maxLength={SERMON_SEO_TITLE_MAX_LENGTH}
        onChange={(event) => onChange({ seoTitle: event.target.value })}
        value={values.seoTitle}
      />
      <BoardTextarea
        data-testid="sermon-seo-description"
        disabled={disabled}
        error={errors.seoDescription}
        id={`sermon-seo-description-${locale}`}
        label="Descripción SEO (opcional)"
        onChange={(event) => onChange({ seoDescription: event.target.value })}
        rows={SEO_DESCRIPTION_ROWS}
        value={values.seoDescription}
      />
      <span
        aria-live="polite"
        className={cn(
          sermonSeoFieldsSermonsPage.counter,
          over && sermonSeoFieldsSermonsPage.counterOver,
        )}
      >
        {values.seoDescription.length}/{SERMON_SEO_DESCRIPTION_MAX_LENGTH}
      </span>
    </>
  );
}
