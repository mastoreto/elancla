import type { LedgerTotalDto } from "@ancla/contracts";
import { formatAmount } from "@/lib/treasury/formatMoney";
import { cn } from "@/lib/utils";
import { printTableStyles } from "../../../components/PrintTable";

const ledgerTotalsTableMovementsPrint = {
  table: cn(printTableStyles.table, "max-w-md"),
  title: cn(printTableStyles.caption),
};

interface LedgerTotalsTableProps {
  title: string;
  totals: readonly LedgerTotalDto[];
}

/** Opening, money in, money out and closing of each currency of a section or of the whole book. */
export function LedgerTotalsTable({ title, totals }: LedgerTotalsTableProps) {
  if (totals.length === 0) return null;
  return (
    <table className={ledgerTotalsTableMovementsPrint.table}>
      <caption className={ledgerTotalsTableMovementsPrint.title}>{title}</caption>
      <thead className={printTableStyles.head}>
        <tr>
          <th className={printTableStyles.headCell} scope="col">
            Moneda
          </th>
          {["Saldo inicial", "Ingresos", "Egresos", "Saldo final"].map((label) => (
            <th
              className={cn(printTableStyles.headCell, printTableStyles.numeric)}
              key={label}
              scope="col"
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {totals.map((total) => (
          <tr className={printTableStyles.row} key={total.currency}>
            <th className={cn(printTableStyles.cell, printTableStyles.emphasis)} scope="row">
              {total.currency}
            </th>
            <td className={cn(printTableStyles.cell, printTableStyles.numeric)}>
              {formatAmount(total.openingBalance)}
            </td>
            <td className={cn(printTableStyles.cell, printTableStyles.numeric)}>
              {formatAmount(total.totalIn)}
            </td>
            <td className={cn(printTableStyles.cell, printTableStyles.numeric)}>
              {formatAmount(total.totalOut)}
            </td>
            <td
              className={cn(
                printTableStyles.cell,
                printTableStyles.numeric,
                printTableStyles.emphasis,
              )}
            >
              {formatAmount(total.closingBalance)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
