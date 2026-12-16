"use client";

import type { PeriodDto } from "@ancla/contracts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Lock, LockOpen } from "lucide-react";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { IconBubble } from "@/components/dashboard/board/icon-bubble";
import { RowIconButton } from "@/components/dashboard/board/row-icon-button";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { formatMoney } from "@/lib/treasury/formatMoney";
import { cn } from "@/lib/utils";
import { monthName } from "../../utils/monthLabel";
import type { PeriodAction } from "../../utils/periodRules";
import { PeriodReopenDialog } from "../PeriodReopenDialog";

const DATE_FORMAT = "d MMM yyyy";

const periodRowSettingsPage = {
  name: cn("flex min-w-0 items-center gap-3"),
  bubble: cn("size-[38px] shrink-0"),
  bubbleIcon: cn("size-[17px]"),
  text: cn("flex min-w-0 flex-col gap-0.5"),
  title: cn("truncate font-bold"),
  detail: cn("text-[12.5px] text-[var(--tinta-apagada)]"),
  note: cn("text-[12.5px] text-[var(--tinta-suave)]"),
  cash: cn("flex flex-col gap-0.5 tabular-nums"),
  status: cn("w-fit"),
  actions: cn("flex justify-end gap-1.5"),
  icon: cn("size-3.5"),
};

interface PeriodRowProps {
  period: PeriodDto;
  columns: string;
  action: PeriodAction;
  onClose: () => void;
}

function closedDetail(period: PeriodDto): string | null {
  if (period.closedAt === null) return null;
  const when = format(parseISO(period.closedAt), DATE_FORMAT, { locale: es });
  return period.closedByName
    ? `Cerrado el ${when} por ${period.closedByName}`
    : `Cerrado el ${when}`;
}

function reopeningsDetail(period: PeriodDto): string | null {
  const count = period.reopenings.length;
  if (count === 0) return null;
  return count === 1 ? "Reabierto 1 vez" : `Reabierto ${count} veces`;
}

/** One month of the year: its state, the cash it held and the action its permissions allow. */
export function PeriodRow({ period, columns, action, onClose }: PeriodRowProps) {
  const closed = period.status === "closed";
  const Icon = closed ? Lock : LockOpen;
  const details = [closedDetail(period), reopeningsDetail(period)].filter(Boolean).join(" · ");
  const label = monthName(period.month);

  return (
    <BoardTableRow
      columns={columns}
      data-testid={`treasury-period-row-${period.year}-${period.month}`}
    >
      <div className={periodRowSettingsPage.name}>
        <IconBubble className={periodRowSettingsPage.bubble} tone={closed ? "ink" : "green"}>
          <Icon aria-hidden="true" className={periodRowSettingsPage.bubbleIcon} />
        </IconBubble>
        <div className={periodRowSettingsPage.text}>
          <span className={periodRowSettingsPage.title}>{label}</span>
          {details ? <span className={periodRowSettingsPage.detail}>{details}</span> : null}
          {period.pendingDepositNote ? (
            <span className={periodRowSettingsPage.note}>
              Sin depositar: {period.pendingDepositNote}
            </span>
          ) : null}
        </div>
      </div>
      <StatusPill className={periodRowSettingsPage.status} tone={closed ? "ink" : "green"}>
        {closed ? "Cerrado" : "Abierto"}
      </StatusPill>
      <span className={periodRowSettingsPage.cash}>
        {period.cashBalances.length === 0
          ? "—"
          : period.cashBalances.map((entry) => (
              <span key={entry.currency}>{formatMoney(entry.balance, entry.currency)}</span>
            ))}
      </span>
      <div className={periodRowSettingsPage.actions}>
        {action === "close" ? (
          <RowIconButton label={`Cerrar ${label}`} onClick={onClose}>
            <Lock aria-hidden="true" className={periodRowSettingsPage.icon} />
          </RowIconButton>
        ) : null}
        {action === "reopen" ? <PeriodReopenDialog period={period} /> : null}
      </div>
    </BoardTableRow>
  );
}
