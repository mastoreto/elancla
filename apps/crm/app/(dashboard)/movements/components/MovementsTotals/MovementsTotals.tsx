import type { MovementTotalsDto } from "@ancla/contracts";
import { formatMoney } from "@/lib/treasury/formatMoney";
import { cn } from "@/lib/utils";

const movementsTotalsMovementsPage = {
  container: cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-3"),
  card: cn("flex flex-col gap-2 rounded-[22px] bg-card p-4 shadow-(--sombra)"),
  currency: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  figures: cn("grid grid-cols-3 gap-2"),
  figure: cn("flex min-w-0 flex-col gap-0.5"),
  label: cn("text-[11.5px] text-[var(--tinta-apagada)]"),
  value: cn("text-[15px] font-bold whitespace-nowrap tabular-nums"),
  income: cn("text-[var(--vida)]"),
  expense: cn("text-primary"),
};

interface MovementsTotalsProps {
  totals: readonly MovementTotalsDto[];
}

/** What the filtered list earned and spent, one card per currency (transfers are neutral). */
export function MovementsTotals({ totals }: MovementsTotalsProps) {
  if (totals.length === 0) return null;
  return (
    <div className={movementsTotalsMovementsPage.container} data-testid="movements-totals">
      {totals.map((total) => (
        <article className={movementsTotalsMovementsPage.card} key={total.currency}>
          <span className={movementsTotalsMovementsPage.currency}>{total.currency}</span>
          <div className={movementsTotalsMovementsPage.figures}>
            <div className={movementsTotalsMovementsPage.figure}>
              <span className={movementsTotalsMovementsPage.label}>Ingresos</span>
              <b
                className={cn(
                  movementsTotalsMovementsPage.value,
                  movementsTotalsMovementsPage.income,
                )}
              >
                {formatMoney(total.income, total.currency)}
              </b>
            </div>
            <div className={movementsTotalsMovementsPage.figure}>
              <span className={movementsTotalsMovementsPage.label}>Egresos</span>
              <b
                className={cn(
                  movementsTotalsMovementsPage.value,
                  movementsTotalsMovementsPage.expense,
                )}
              >
                {formatMoney(total.expense, total.currency)}
              </b>
            </div>
            <div className={movementsTotalsMovementsPage.figure}>
              <span className={movementsTotalsMovementsPage.label}>Neto</span>
              <b className={movementsTotalsMovementsPage.value}>
                {formatMoney(total.net, total.currency)}
              </b>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
