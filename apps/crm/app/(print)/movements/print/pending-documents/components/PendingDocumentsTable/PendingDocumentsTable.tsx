import type { PendingDocumentsDto } from "@ancla/contracts";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { formatAmount, formatMoney } from "@/lib/treasury/formatMoney";
import { DOCUMENT_TYPE_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { printTableStyles } from "../../../components/PrintTable";

const NO_VALUE = "—";
const COLUMNS = [
  { label: "Fecha", numeric: false },
  { label: "N.º", numeric: false },
  { label: "Pagado a · Concepto", numeric: false },
  { label: "Cuenta · Medio", numeric: false },
  { label: "Respaldo", numeric: false },
  { label: "Días", numeric: true },
  { label: "Monto", numeric: true },
] as const;

const pendingDocumentsTableMovementsPrint = {
  container: cn("flex flex-col gap-4"),
  count: cn("text-[12px]"),
  totals: cn("flex flex-col gap-1 self-end break-inside-avoid text-[12px]"),
  totalsTitle: cn("font-bold"),
  total: cn("flex justify-between gap-8 font-code tabular-nums"),
  empty: cn("text-[12px] text-neutral-600"),
};

type Row = PendingDocumentsDto["rows"][number];

function expectedDocument(row: Row): string {
  const type = row.documentType ? DOCUMENT_TYPE_LABELS[row.documentType] : null;
  return [type, row.documentNumber].filter(Boolean).join(" ") || NO_VALUE;
}

function paidWith(row: Row): string {
  const method = row.paymentMethod ? PAYMENT_METHOD_LABELS[row.paymentMethod] : null;
  return [row.accountName, method, row.paymentReference].filter(Boolean).join(" · ");
}

interface PendingDocumentsTableProps {
  pending: PendingDocumentsDto;
}

/** The expenses that went out without their backing, oldest first, with the total per currency. */
export function PendingDocumentsTable({ pending }: PendingDocumentsTableProps) {
  if (pending.rows.length === 0) {
    return (
      <p className={pendingDocumentsTableMovementsPrint.empty}>
        No hay egresos con respaldo pendiente en este período.
      </p>
    );
  }
  return (
    <div className={pendingDocumentsTableMovementsPrint.container}>
      <p className={pendingDocumentsTableMovementsPrint.count}>
        {pending.rowCount} {pending.rowCount === 1 ? "egreso" : "egresos"} sin respaldo
      </p>
      <table className={printTableStyles.table}>
        <thead className={printTableStyles.head}>
          <tr>
            {COLUMNS.map((column) => (
              <th
                className={cn(
                  printTableStyles.headCell,
                  column.numeric && printTableStyles.numeric,
                )}
                key={column.label}
                scope="col"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pending.rows.map((row) => (
            <tr className={printTableStyles.row} key={row.movementId}>
              <td className={cn(printTableStyles.cell, "whitespace-nowrap")}>
                {formatPlatformDate(row.operationDate)}
              </td>
              <td className={cn(printTableStyles.cell, "font-code whitespace-nowrap")}>
                {row.code}
              </td>
              <td className={printTableStyles.cell}>
                {row.counterpartyName ?? NO_VALUE}
                <span className={printTableStyles.muted}>{row.concept}</span>
                {row.documentNote ? (
                  <span className={printTableStyles.muted}>Motivo: {row.documentNote}</span>
                ) : null}
              </td>
              <td className={printTableStyles.cell}>{paidWith(row)}</td>
              <td className={printTableStyles.cell}>{expectedDocument(row)}</td>
              <td className={cn(printTableStyles.cell, printTableStyles.numeric)}>
                {row.daysPending}
              </td>
              <td
                className={cn(
                  printTableStyles.cell,
                  printTableStyles.numeric,
                  printTableStyles.emphasis,
                )}
              >
                {row.currency} {formatAmount(row.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={pendingDocumentsTableMovementsPrint.totals}>
        <span className={pendingDocumentsTableMovementsPrint.totalsTitle}>Total sin respaldo</span>
        {pending.totals.map((total) => (
          <span className={pendingDocumentsTableMovementsPrint.total} key={total.currency}>
            <span>
              {total.count} {total.count === 1 ? "egreso" : "egresos"}
            </span>
            <span>{formatMoney(total.amount, total.currency)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
