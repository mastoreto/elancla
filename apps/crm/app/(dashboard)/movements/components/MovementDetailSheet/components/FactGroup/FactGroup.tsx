import type * as React from "react";
import { cn } from "@/lib/utils";

const factGroupMovementsPage = {
  group: cn("flex flex-col gap-2"),
  title: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  list: cn(
    "grid grid-cols-1 gap-x-6 gap-y-4 rounded-2xl bg-card p-4 sm:grid-cols-2",
    "shadow-[inset_0_0_0_1px_var(--border)]",
  ),
};

interface FactGroupProps {
  title: string;
  /** `FactRow`s: each one a `dt` with its `dd`. */
  children: React.ReactNode;
}

/** A block of related facts on its own surface, so the panel reads in chunks. */
export function FactGroup({ title, children }: FactGroupProps) {
  return (
    <section className={factGroupMovementsPage.group}>
      <h3 className={factGroupMovementsPage.title}>{title}</h3>
      <dl className={factGroupMovementsPage.list}>{children}</dl>
    </section>
  );
}
