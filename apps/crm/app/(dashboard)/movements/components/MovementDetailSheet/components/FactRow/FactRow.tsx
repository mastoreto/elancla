import type * as React from "react";
import { cn } from "@/lib/utils";

const factRowMovementsPage = {
  row: cn("flex min-w-0 flex-col gap-1"),
  wide: cn("sm:col-span-2"),
  label: cn("text-xs font-medium text-[var(--tinta-apagada)]"),
  value: cn("text-[14.5px] font-semibold break-words text-foreground"),
};

interface FactRowProps {
  label: string;
  /** Spans both columns: for long text such as a description. */
  wide?: boolean;
  children: React.ReactNode;
}

/** One labelled fact of the detail panel (a `dt` and its `dd`). */
export function FactRow({ label, wide = false, children }: FactRowProps) {
  return (
    <div className={cn(factRowMovementsPage.row, wide && factRowMovementsPage.wide)}>
      <dt className={factRowMovementsPage.label}>{label}</dt>
      <dd className={factRowMovementsPage.value}>{children}</dd>
    </div>
  );
}
