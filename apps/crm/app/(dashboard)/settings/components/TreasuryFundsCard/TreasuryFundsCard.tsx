import type { FundDto } from "@ancla/contracts";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import {
  BoardTableHead,
  BoardTableList,
  BoardTableRow,
} from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { FUND_KIND_LABELS } from "@/lib/treasury/treasuryLabels";
import { cn } from "@/lib/utils";

const COLUMNS = "1.6fr 1fr 110px";
const HEADERS = ["Fondo", "Tipo", "Estado"];

const treasuryFundsCardSettingsPage = {
  card: cn("flex flex-col gap-1 p-5"),
  name: cn("font-bold"),
  status: cn("w-fit"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface TreasuryFundsCardProps {
  funds: FundDto[];
}

/** The funds, read-only: the general one and one per ministry are created by the system (D-49). */
export function TreasuryFundsCard({ funds }: TreasuryFundsCardProps) {
  return (
    <BoardCard className={treasuryFundsCardSettingsPage.card}>
      <BoardCardHeader
        subtitle="Un movimiento sin fondo va al general. Cada ministerio tiene el suyo, creado al darlo de alta."
        title="Fondos"
      />
      {funds.length === 0 ? (
        <p className={treasuryFundsCardSettingsPage.empty}>Todavía no hay fondos.</p>
      ) : (
        <>
          <BoardTableHead columns={COLUMNS} labels={HEADERS} />
          <BoardTableList>
            {funds.map((fund) => {
              const archived = fund.archivedAt !== null;
              return (
                <BoardTableRow columns={COLUMNS} key={fund.id}>
                  <span className={treasuryFundsCardSettingsPage.name}>{fund.name}</span>
                  <span>{FUND_KIND_LABELS[fund.kind]}</span>
                  <StatusPill
                    className={treasuryFundsCardSettingsPage.status}
                    tone={archived ? "ink" : "green"}
                  >
                    {archived ? "Archivado" : "Activo"}
                  </StatusPill>
                </BoardTableRow>
              );
            })}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
