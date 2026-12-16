import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  info: cn("bg-secondary text-[var(--tinta-suave)]"),
  warning: cn("bg-[var(--oro-50)] text-[var(--tinta-suave)]"),
} satisfies Record<string, string>;

const printNoticeMovementsPrint = {
  base: cn("rounded-[18px] px-4 py-3.5 text-[13px] leading-normal"),
};

interface PrintNoticeProps {
  tone?: keyof typeof TONES;
  children: ReactNode;
}

/** A message for the screen only: it never reaches the paper. */
export function PrintNotice({ tone = "info", children }: PrintNoticeProps) {
  return (
    <p className={cn(printNoticeMovementsPrint.base, TONES[tone], "print:hidden")} role="status">
      {children}
    </p>
  );
}
