import type * as React from "react";
import { cn } from "@/lib/utils";

const factRowMovementsPage = {
  row: cn("flex flex-col gap-0.5"),
  label: cn("text-[12px] font-bold text-[var(--tinta-apagada)]"),
  value: cn("text-[14px] break-words text-foreground"),
};

interface FactRowProps {
  label: string;
  children: React.ReactNode;
}

/** One labelled fact of the detail panel (a `dt` and its `dd`). */
export function FactRow({ label, children }: FactRowProps) {
  return (
    <div className={factRowMovementsPage.row}>
      <dt className={factRowMovementsPage.label}>{label}</dt>
      <dd className={factRowMovementsPage.value}>{children}</dd>
    </div>
  );
}
