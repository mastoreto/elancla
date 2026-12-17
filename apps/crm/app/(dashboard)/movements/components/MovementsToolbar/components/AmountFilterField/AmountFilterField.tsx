"use client";

import { useState } from "react";
import { boardControlStyles } from "@/components/dashboard/board/board-field";
import { parseMoneyInput } from "@/lib/treasury/parseMoneyInput";
import { cn } from "@/lib/utils";

const amountFilterFieldMovementsPage = {
  field: cn(boardControlStyles.pill, "w-[120px] text-[var(--tinta-suave)]"),
  invalid: cn("shadow-[inset_0_0_0_1.5px_var(--granada)]"),
};

interface AmountFilterFieldProps {
  label: string;
  /** The amount filtering now, as the API takes it ("1500.50"), or empty. */
  value: string;
  onCommit: (value: string | undefined) => void;
  className?: string;
}

/** A minimum or maximum amount: applied on Enter or blur when it reads as an amount. */
export function AmountFilterField({ label, value, onCommit, className }: AmountFilterFieldProps) {
  const [draft, setDraft] = useState(value.replace(".", ","));
  const parsed = draft.trim() === "" ? undefined : parseMoneyInput(draft);
  const invalid = draft.trim() !== "" && parsed === null;

  const commit = (): void => {
    if (invalid) return;
    const next = parsed ?? undefined;
    if ((next ?? "") !== value) onCommit(next);
  };

  return (
    <input
      aria-invalid={invalid}
      aria-label={label}
      className={cn(
        amountFilterFieldMovementsPage.field,
        invalid && amountFilterFieldMovementsPage.invalid,
        className,
      )}
      inputMode="decimal"
      onBlur={commit}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
      }}
      placeholder={label}
      value={draft}
    />
  );
}
