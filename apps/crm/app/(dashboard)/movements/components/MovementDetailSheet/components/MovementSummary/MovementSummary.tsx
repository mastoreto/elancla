import type { MovementDetailDto } from "@ancla/contracts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import type * as React from "react";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { formatMoney } from "@/lib/treasury/formatMoney";
import { MOVEMENT_KIND_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { describeMovementStatus } from "../../../../utils";

const LONG_DATE = "d 'de' MMMM 'de' yyyy";

const movementSummaryMovementsPage = {
  card: cn(
    "flex flex-col gap-4 rounded-[22px] bg-card p-5",
    "shadow-[inset_0_0_0_1px_var(--border)]",
  ),
  top: cn("flex flex-wrap items-center justify-between gap-2"),
  kind: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  amount: cn("font-display text-[32px] leading-none font-medium tracking-tight tabular-nums"),
  income: cn("text-[var(--vida)]"),
  expense: cn("text-primary"),
  neutral: cn("text-foreground"),
  struck: cn("line-through opacity-60"),
  meta: cn("text-[13.5px] text-[var(--tinta-suave)]"),
  actions: cn("flex flex-wrap gap-2.5 border-t border-border pt-4"),
};

interface MovementSummaryProps {
  detail: MovementDetailDto;
  /** The buttons the entry's state allows; `null` when there are none. */
  actions: React.ReactNode | null;
}

function amountTone(detail: MovementDetailDto): string {
  if (detail.kind === "account_transfer" || detail.kind === "fund_transfer") {
    return movementSummaryMovementsPage.neutral;
  }
  return detail.direction === "in"
    ? movementSummaryMovementsPage.income
    : movementSummaryMovementsPage.expense;
}

/** The headline of one entry: what it is, how much, when and where, and what can be done. */
export function MovementSummary({ detail, actions }: MovementSummaryProps) {
  const status = describeMovementStatus(detail);
  const cancelled = detail.voided || detail.status === "voided" || detail.status === "rejected";
  const date = format(parseISO(detail.operationDate), LONG_DATE, { locale: es });

  return (
    <div className={movementSummaryMovementsPage.card} data-testid="movement-summary">
      <div className={movementSummaryMovementsPage.top}>
        <span className={movementSummaryMovementsPage.kind}>
          {MOVEMENT_KIND_LABELS[detail.kind]}
        </span>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
      </div>
      <p
        className={cn(
          movementSummaryMovementsPage.amount,
          amountTone(detail),
          cancelled && movementSummaryMovementsPage.struck,
        )}
      >
        {detail.direction === "in" ? "+ " : "− "}
        {formatMoney(detail.amount, detail.currency)}
      </p>
      <p className={movementSummaryMovementsPage.meta}>
        {date}
        {detail.scheduled ? " (programado)" : ""} · {detail.accountName}
      </p>
      {actions === null ? null : (
        <div className={movementSummaryMovementsPage.actions}>{actions}</div>
      )}
    </div>
  );
}
