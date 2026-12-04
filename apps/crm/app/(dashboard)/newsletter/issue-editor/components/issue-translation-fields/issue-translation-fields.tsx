"use client";

import { NEWSLETTER_SUBJECT_MAX_LENGTH } from "@ancla/contracts";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { RichTextEditor } from "@/components/RichTextEditor";
import { cn } from "@/lib/utils";
import type { IssueField, IssueTranslationValues } from "../../types";

const issueTranslationFieldsNewsletterPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
  bodyField: cn("m-0 flex min-w-0 flex-col gap-[7px] border-0 p-0"),
  bodyLabel: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  bodyEditor: cn("overflow-hidden rounded-2xl shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)]"),
  bodyError: cn("text-xs font-semibold text-primary"),
};

interface IssueTranslationFieldsProps {
  /** Suffix of the field ids; unique per language. */
  locale: string;
  values: IssueTranslationValues;
  errors: Partial<Record<IssueField, string>>;
  disabled: boolean;
  onChange: (patch: Partial<IssueTranslationValues>) => void;
}

/** The subject and the body of one language of an issue. */
export function IssueTranslationFields({
  locale,
  values,
  errors,
  disabled,
  onChange,
}: IssueTranslationFieldsProps) {
  const subjectOver = values.subject.length > NEWSLETTER_SUBJECT_MAX_LENGTH;
  return (
    <>
      <BoardInput
        data-testid="issue-subject"
        disabled={disabled}
        error={errors.subject}
        id={`issue-subject-${locale}`}
        label="Asunto"
        onChange={(event) => onChange({ subject: event.target.value })}
        value={values.subject}
      />
      <span
        aria-live="polite"
        className={cn(
          issueTranslationFieldsNewsletterPage.counter,
          subjectOver && issueTranslationFieldsNewsletterPage.counterOver,
        )}
      >
        {values.subject.length}/{NEWSLETTER_SUBJECT_MAX_LENGTH}
      </span>
      <fieldset className={issueTranslationFieldsNewsletterPage.bodyField}>
        <legend className={issueTranslationFieldsNewsletterPage.bodyLabel}>Contenido</legend>
        <div className={issueTranslationFieldsNewsletterPage.bodyEditor} data-testid="issue-body">
          <RichTextEditor
            disabled={disabled}
            format="json"
            hasError={Boolean(errors.body)}
            onChange={(body) => onChange({ body })}
            placeholder="Escribe el mensaje que recibirán los suscriptores…"
            value={values.body}
          />
        </div>
        {errors.body ? (
          <p className={issueTranslationFieldsNewsletterPage.bodyError}>{errors.body}</p>
        ) : null}
      </fieldset>
    </>
  );
}
