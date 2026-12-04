"use client";

import type { RichTextDoc } from "@ancla/contracts";
import { RichTextEditor } from "@/components/RichTextEditor";
import { cn } from "@/lib/utils";

const sermonRichTextFieldSermonsPage = {
  label: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  error: cn("text-xs font-semibold text-primary"),
};

interface SermonRichTextFieldProps {
  label: string;
  testId: string;
  value: RichTextDoc;
  error?: string;
  disabled: boolean;
  onChange: (doc: RichTextDoc) => void;
}

/** A labelled rich text box in the base format (no blog-only nodes). */
export function SermonRichTextField({
  label,
  testId,
  value,
  error,
  disabled,
  onChange,
}: SermonRichTextFieldProps) {
  return (
    <div data-testid={testId}>
      <span className={sermonRichTextFieldSermonsPage.label}>{label}</span>
      <RichTextEditor
        disabled={disabled}
        format="json"
        hasError={Boolean(error)}
        onChange={onChange}
        value={value}
      />
      {error ? <p className={sermonRichTextFieldSermonsPage.error}>{error}</p> : null}
    </div>
  );
}
