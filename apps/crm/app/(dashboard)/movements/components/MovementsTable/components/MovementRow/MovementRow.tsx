import type { MovementDto } from "@ancla/contracts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeftRight, CircleDollarSign, Heart, Lock } from "lucide-react";
import Link from "next/link";
import { BoardTableRow, boardTableRowLinkClass } from "@/components/dashboard/board/board-table";
import { IconBubble } from "@/components/dashboard/board/icon-bubble";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { formatMoney } from "@/lib/treasury/formatMoney";
import { MOVEMENT_KIND_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { describeMovementStatus, movementCounts } from "../../../../utils";

const DATE_FORMAT = "d MMM yyyy";

const movementRowMovementsPage = {
  date: cn("flex flex-col gap-0.5 text-[13px] whitespace-nowrap text-[var(--tinta-suave)]"),
  dateLine: cn("flex items-center gap-1.5"),
  lock: cn("size-3 shrink-0 text-[var(--tinta-apagada)]"),
  code: cn("text-[11.5px] text-[var(--tinta-apagada)] tabular-nums"),
  concept: cn("flex min-w-0 basis-full items-center gap-3 sm:basis-auto"),
  bubble: cn("size-[38px] shrink-0"),
  bubbleIcon: cn("size-[17px]"),
  conceptText: cn("flex min-w-0 flex-col gap-0.5"),
  conceptName: cn("truncate font-bold", boardTableRowLinkClass),
  conceptDetail: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  muted: cn("min-w-0 truncate text-[13px] text-[var(--tinta-suave)]"),
  amount: cn("text-right font-bold whitespace-nowrap tabular-nums"),
  income: cn("text-[var(--vida)]"),
  expense: cn("text-primary"),
  neutral: cn("text-[var(--tinta-suave)]"),
  emptyCell: cn("max-sm:hidden"),
  dimmed: cn("opacity-55"),
  struck: cn("line-through"),
  status: cn("flex flex-col items-start gap-1"),
  balance: cn("text-right text-[13px] whitespace-nowrap text-[var(--tinta-suave)] tabular-nums"),
};

interface MovementRowProps {
  movement: MovementDto;
  columns: string;
  /** Where the row opens the detail panel. */
  href: string;
  generalFundId: string | null;
  /** The entry's month is closed: nothing in it changes until the board reopens it. */
  locked?: boolean;
  /** The balance after this row; `undefined` when the list has no balance column. */
  balance?: string | null;
}

function isTransfer(kind: MovementDto["kind"]): boolean {
  return kind === "account_transfer" || kind === "fund_transfer";
}

/** The amount tone: transfers move money without earning or spending it. */
function amountTone(movement: MovementDto): string {
  if (isTransfer(movement.kind) || movement.kind === "opening_balance") {
    return movementRowMovementsPage.neutral;
  }
  return movement.direction === "in"
    ? movementRowMovementsPage.income
    : movementRowMovementsPage.expense;
}

function conceptDetail(movement: MovementDto, generalFundId: string | null): string {
  // The fund shows only when somebody chose one: the general fund is where everything goes.
  const fund = movement.fundId === generalFundId ? null : movement.fundName;
  return [movement.counterpartyName, fund].filter(Boolean).join(" · ");
}

function RowIcon({ kind, direction }: Pick<MovementDto, "kind" | "direction">) {
  if (isTransfer(kind))
    return <ArrowLeftRight aria-hidden="true" className={movementRowMovementsPage.bubbleIcon} />;
  const Icon = direction === "in" ? Heart : CircleDollarSign;
  return <Icon aria-hidden="true" className={movementRowMovementsPage.bubbleIcon} />;
}

/** One entry of the cash book: the amount goes under "Ingreso" or "Egreso" by its direction. */
export function MovementRow({
  movement,
  columns,
  href,
  generalFundId,
  locked = false,
  balance,
}: MovementRowProps) {
  const status = describeMovementStatus(movement);
  const counts = movementCounts(movement);
  const cancelled =
    movement.voided || movement.status === "voided" || movement.status === "rejected";
  const amount = formatMoney(movement.amount, movement.currency);
  const amountClass = cn(
    movementRowMovementsPage.amount,
    amountTone(movement),
    cancelled && movementRowMovementsPage.struck,
  );
  const incoming = movement.direction === "in";
  const detail = conceptDetail(movement, generalFundId);
  const pendingDocument = movement.kind === "expense" && movement.documentStatus === "pending";

  return (
    <BoardTableRow
      className={cn(!counts && movementRowMovementsPage.dimmed)}
      columns={columns}
      data-testid={`movement-row-${movement.id}`}
    >
      <span className={movementRowMovementsPage.date}>
        <span className={movementRowMovementsPage.dateLine}>
          {format(parseISO(movement.operationDate), DATE_FORMAT, { locale: es })}
          {locked ? (
            <Lock
              aria-label="Mes cerrado"
              className={movementRowMovementsPage.lock}
              data-testid={`movement-locked-${movement.id}`}
              role="img"
            />
          ) : null}
        </span>
        <span className={movementRowMovementsPage.code}>{movement.code}</span>
      </span>
      <span className={movementRowMovementsPage.concept}>
        <IconBubble
          className={movementRowMovementsPage.bubble}
          tone={isTransfer(movement.kind) ? "ink" : incoming ? "green" : "rose"}
        >
          <RowIcon direction={movement.direction} kind={movement.kind} />
        </IconBubble>
        <span className={movementRowMovementsPage.conceptText}>
          <Link className={movementRowMovementsPage.conceptName} href={href} scroll={false}>
            {movement.concept}
          </Link>
          {detail ? <span className={movementRowMovementsPage.conceptDetail}>{detail}</span> : null}
        </span>
      </span>
      <span className={movementRowMovementsPage.muted}>
        {movement.categoryName ?? MOVEMENT_KIND_LABELS[movement.kind]}
      </span>
      <span className={movementRowMovementsPage.muted}>{movement.accountName}</span>
      <span className={cn(amountClass, !incoming && movementRowMovementsPage.emptyCell)}>
        {incoming ? amount : null}
      </span>
      <span className={cn(amountClass, incoming && movementRowMovementsPage.emptyCell)}>
        {incoming ? null : amount}
      </span>
      <span className={movementRowMovementsPage.status}>
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        {pendingDocument ? <StatusPill tone="gold">Sin respaldo</StatusPill> : null}
      </span>
      {balance === undefined ? null : (
        <span className={movementRowMovementsPage.balance}>
          {balance === null ? "—" : formatMoney(balance, movement.currency)}
        </span>
      )}
    </BoardTableRow>
  );
}
