"use client";

import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
} from "@ancla/contracts";
import {
  BoardFormSection,
  BoardInput,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { AnnouncementTranslationField, AnnouncementTranslationValues } from "../../types";

const BODY_ROWS = 5;

const announcementTranslationFieldsAnnouncementsPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface AnnouncementTranslationFieldsProps {
  /** Suffix of the field ids; unique per language. */
  locale: string;
  values: AnnouncementTranslationValues;
  errors: Partial<Record<AnnouncementTranslationField, string>>;
  disabled: boolean;
  onChange: (patch: Partial<AnnouncementTranslationValues>) => void;
}

/** The fields of one language of an announcement: title, plain-text body and button label. */
export function AnnouncementTranslationFields({
  locale,
  values,
  errors,
  disabled,
  onChange,
}: AnnouncementTranslationFieldsProps) {
  const bodyOver = values.body.length > ANNOUNCEMENT_BODY_MAX_LENGTH;
  return (
    <BoardFormSection>
      <BoardInput
        data-testid="announcement-title"
        disabled={disabled}
        error={errors.title}
        id={`announcement-title-${locale}`}
        label="Título"
        maxLength={ANNOUNCEMENT_TITLE_MAX_LENGTH}
        onChange={(event) => onChange({ title: event.target.value })}
        value={values.title}
      />
      <BoardTextarea
        data-testid="announcement-body"
        disabled={disabled}
        error={errors.body}
        id={`announcement-body-${locale}`}
        label="Texto (texto plano)"
        onChange={(event) => onChange({ body: event.target.value })}
        rows={BODY_ROWS}
        value={values.body}
      />
      <span
        aria-live="polite"
        className={cn(
          announcementTranslationFieldsAnnouncementsPage.counter,
          bodyOver && announcementTranslationFieldsAnnouncementsPage.counterOver,
        )}
      >
        {values.body.length}/{ANNOUNCEMENT_BODY_MAX_LENGTH}
      </span>
      <BoardInput
        data-testid="announcement-button-label"
        disabled={disabled}
        error={errors.buttonLabel}
        hint="Solo si el aviso tiene enlace: el texto del botón en este idioma."
        id={`announcement-button-label-${locale}`}
        label="Etiqueta del botón (opcional)"
        maxLength={ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH}
        onChange={(event) => onChange({ buttonLabel: event.target.value })}
        value={values.buttonLabel}
      />
    </BoardFormSection>
  );
}
