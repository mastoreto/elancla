"use client";

import { DatePicker, type DatePickerProps } from "@/components/date-picker";
import { BoardField } from "../board-field";
import { boardFormStyles } from "../board-form";

interface BoardDateInputProps extends Omit<DatePickerProps, "id" | "invalid" | "variant"> {
  label: string;
  id: string;
  error?: string;
  hint?: string;
}

/** Labelled date/datetime/time picker with the board's error and hint lines. */
export function BoardDateInput({ label, id, error, hint, ...props }: BoardDateInputProps) {
  return (
    <BoardField htmlFor={id} label={label}>
      <DatePicker id={id} invalid={Boolean(error)} {...props} />
      {error ? <span className={boardFormStyles.error}>{error}</span> : null}
      {hint ? <span className={boardFormStyles.hint}>{hint}</span> : null}
    </BoardField>
  );
}
