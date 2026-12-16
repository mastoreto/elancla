import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { cn } from "@/lib/utils";
import type { FundBalance } from "../../types";

const fundBalancesCardDashboardPage = {
  list: cn("flex flex-col gap-1"),
  row: cn(
    "flex items-center justify-between gap-3.5 rounded-2xl border-b border-[rgba(42,21,26,0.08)] px-[18px] py-[13px] text-sm",
  ),
  name: cn("min-w-0 truncate font-bold"),
  amount: cn("tabular-nums whitespace-nowrap"),
  overdrawn: cn("text-primary"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface FundBalancesCardProps {
  funds: FundBalance[];
}

/** What each fund holds, per currency: the general fund and the money of each ministry. */
export function FundBalancesCard({ funds }: FundBalancesCardProps) {
  return (
    <BoardCard>
      <BoardCardHeader subtitle="Por fondo y moneda" title="Saldos por fondo" />
      {funds.length === 0 ? (
        <p className={fundBalancesCardDashboardPage.empty}>Todavía no hay saldos por fondo.</p>
      ) : (
        <ul className={fundBalancesCardDashboardPage.list}>
          {funds.map((fund) => (
            <li className={fundBalancesCardDashboardPage.row} key={fund.id}>
              <span className={fundBalancesCardDashboardPage.name}>{fund.name}</span>
              <b
                className={cn(
                  fundBalancesCardDashboardPage.amount,
                  fund.overdrawn && fundBalancesCardDashboardPage.overdrawn,
                )}
              >
                {fund.value}
              </b>
            </li>
          ))}
        </ul>
      )}
    </BoardCard>
  );
}
