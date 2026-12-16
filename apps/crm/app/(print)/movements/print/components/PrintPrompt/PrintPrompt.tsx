import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { cn } from "@/lib/utils";

const printPromptMovementsPrint = {
  page: cn("mx-auto flex min-h-svh max-w-3xl flex-col gap-5 px-4 py-8"),
  header: cn("flex flex-col gap-1.5"),
  title: cn("font-display text-2xl font-medium tracking-tight"),
  description: cn("text-[14px] leading-normal text-[var(--tinta-suave)]"),
  back: cn("self-start"),
  icon: cn("size-4"),
};

interface PrintPromptProps {
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
  children: ReactNode;
}

/** The screen before a document exists: it asks for the period, or says why it cannot be made. */
export function PrintPrompt({
  title,
  description,
  backHref,
  backLabel,
  children,
}: PrintPromptProps) {
  return (
    <main className={printPromptMovementsPrint.page}>
      <BoardButton
        className={printPromptMovementsPrint.back}
        href={backHref}
        prefetch={false}
        variant="outline"
      >
        <ArrowLeft aria-hidden="true" className={printPromptMovementsPrint.icon} />
        {backLabel}
      </BoardButton>
      <header className={printPromptMovementsPrint.header}>
        <h1 className={printPromptMovementsPrint.title}>{title}</h1>
        <p className={printPromptMovementsPrint.description}>{description}</p>
      </header>
      {children}
    </main>
  );
}
