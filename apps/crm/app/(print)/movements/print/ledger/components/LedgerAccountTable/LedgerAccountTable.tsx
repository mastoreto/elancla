import type { LedgerAccountDto, LedgerRowDto } from "@ancla/contracts";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { formatAmount } from "@/lib/treasury/formatMoney";
import {
  ACCOUNT_KIND_LABELS,
  DOCUMENT_TYPE_LABELS,
  MOVEMENT_KIND_LABELS,
} from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";
import { printTableStyles } from "../../../components/PrintTable";

const NO_VALUE = "—";
const COLUMNS = [
  { label: "Fecha", numeric: false },
  { label: "N.º", numeric: false },
  { label: "Concepto", numeric: false },
  { label: "Rubro · Fondo", numeric: false },
  { label: "Ingreso", numeric: true },
  { label: "Egreso", numeric: true },
  { label: "Saldo", numeric: true },
] as const;

const ledgerAccountTableMovementsPrint = {
  container: cn("flex flex-col gap-1"),
  title: cn("text-[12px] font-bold"),
  detail: cn("font-normal text-neutral-600"),
  numeric: cn(printTableStyles.cell, printTableStyles.numeric),
  code: cn(printTableStyles.cell, "font-code whitespace-nowrap"),
};

function rowDocument(row: LedgerRowDto): string | null {
  if (row.documentType === null && row.documentNumber === null) return null;
  const type = row.documentType ? DOCUMENT_TYPE_LABELS[row.documentType] : "Respaldo";
  return row.documentNumber ? `${type} ${row.documentNumber}` : type;
}

function rowCategory(row: LedgerRowDto): string {
  return [row.categoryName, row.fundName].filter(Boolean).join(" · ") || NO_VALUE;
}

function LedgerRow({ row }: { row: LedgerRowDto }) {
  const document = rowDocument(row);
  const crossedOut = row.voided ? printTableStyles.voided : undefined;
  return (
    <tr className={printTableStyles.row}>
      <td className={cn(printTableStyles.cell, "whitespace-nowrap", crossedOut)}>
        {formatPlatformDate(row.operationDate)}
      </td>
      <td className={cn(ledgerAccountTableMovementsPrint.code, crossedOut)}>{row.code}</td>
      <td className={cn(printTableStyles.cell, crossedOut)}>
        {row.concept}
        {row.voided ? <span className={printTableStyles.tag}>Anulado</span> : null}
        {row.counterEntry ? <span className={printTableStyles.tag}>Contra-asiento</span> : null}
        <span className={printTableStyles.muted}>
          {[MOVEMENT_KIND_LABELS[row.kind], row.counterpartyName, document]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </td>
      <td className={cn(printTableStyles.cell, crossedOut)}>{rowCategory(row)}</td>
      <td className={cn(ledgerAccountTableMovementsPrint.numeric, crossedOut)}>
        {row.amountIn === null ? "" : formatAmount(row.amountIn)}
      </td>
      <td className={cn(ledgerAccountTableMovementsPrint.numeric, crossedOut)}>
        {row.amountOut === null ? "" : formatAmount(row.amountOut)}
      </td>
      <td className={cn(ledgerAccountTableMovementsPrint.numeric, printTableStyles.emphasis)}>
        {formatAmount(row.balance)}
      </td>
    </tr>
  );
}

interface SummaryRowProps {
  label: string;
  balance: string;
  totalIn?: string;
  totalOut?: string;
}

function SummaryRow({ label, balance, totalIn, totalOut }: SummaryRowProps) {
  return (
    <tr className={printTableStyles.summaryRow}>
      <td className={printTableStyles.cell} colSpan={4}>
        {label}
      </td>
      <td className={ledgerAccountTableMovementsPrint.numeric}>
        {totalIn === undefined ? "" : formatAmount(totalIn)}
      </td>
      <td className={ledgerAccountTableMovementsPrint.numeric}>
        {totalOut === undefined ? "" : formatAmount(totalOut)}
      </td>
      <td className={ledgerAccountTableMovementsPrint.numeric}>{formatAmount(balance)}</td>
    </tr>
  );
}

interface LedgerAccountTableProps {
  account: LedgerAccountDto;
}

/** One account of the book: the opening balance, each entry with its running balance, the closing. */
export function LedgerAccountTable({ account }: LedgerAccountTableProps) {
  const detail = [
    ACCOUNT_KIND_LABELS[account.kind],
    account.bankName,
    account.number,
    account.currency,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <section className={ledgerAccountTableMovementsPrint.container}>
      <h3 className={ledgerAccountTableMovementsPrint.title}>
        {account.name} <span className={ledgerAccountTableMovementsPrint.detail}>({detail})</span>
      </h3>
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
          <SummaryRow balance={account.openingBalance} label="Saldo inicial" />
          {account.rows.map((row) => (
            <LedgerRow key={row.movementId} row={row} />
          ))}
          <SummaryRow
            balance={account.closingBalance}
            label="Saldo final"
            totalIn={account.totalIn}
            totalOut={account.totalOut}
          />
        </tbody>
      </table>
    </section>
  );
}
