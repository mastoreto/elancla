import type { MovementDto } from "@ancla/contracts";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { cn } from "@/lib/utils";
import type { MovementsView } from "../../types";
import { buildMovementsHref, type ClosedPeriods, isInClosedPeriod } from "../../utils";
import { MovementRow } from "./components/MovementRow";

const BASE_COLUMNS = "112px minmax(0,2.2fr) minmax(0,1fr) minmax(0,1fr) 116px 116px 128px";
const BALANCE_COLUMN = " 116px";
const BASE_HEADERS = ["Fecha", "Concepto", "Rubro", "Cuenta", "Ingreso", "Egreso", "Estado"];
const AMOUNT_HEADERS = ["Ingreso", "Egreso", "Saldo"];

const movementsTableMovementsPage = {
  empty: cn("py-10 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface MovementsTableProps {
  items: readonly MovementDto[];
  view: MovementsView;
  generalFundId: string | null;
  /** The balance after each row, by id; `null` when the list has no balance column. */
  balances: ReadonlyMap<string, string | null> | null;
  /** The closed months: their rows show a lock. */
  closedPeriods: ClosedPeriods;
  /** Whether any filter narrows the list: it changes what an empty list says. */
  filtered: boolean;
}

/** The cash book as a table; each row opens the detail panel through the address. */
export function MovementsTable({
  items,
  view,
  generalFundId,
  balances,
  closedPeriods,
  filtered,
}: MovementsTableProps) {
  if (items.length === 0) {
    return (
      <p className={movementsTableMovementsPage.empty}>
        {filtered
          ? "Ningún movimiento coincide con los filtros."
          : "Todavía no hay movimientos registrados."}
      </p>
    );
  }
  const columns = balances ? `${BASE_COLUMNS}${BALANCE_COLUMN}` : BASE_COLUMNS;
  const headers = balances ? [...BASE_HEADERS, "Saldo"] : BASE_HEADERS;
  return (
    <>
      <BoardTableHead alignEnd={AMOUNT_HEADERS} columns={columns} labels={headers} />
      <BoardTableList>
        {items.map((movement) => (
          <MovementRow
            balance={balances ? (balances.get(movement.id) ?? null) : undefined}
            columns={columns}
            generalFundId={generalFundId}
            href={buildMovementsHref({ ...view, detailId: movement.id })}
            key={movement.id}
            locked={isInClosedPeriod(closedPeriods, movement.operationDate)}
            movement={movement}
          />
        ))}
      </BoardTableList>
    </>
  );
}
