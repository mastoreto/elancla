"use client";

import { PERMISSIONS, type TreasuryCurrenciesDto } from "@ancla/contracts";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import {
  BoardTableHead,
  BoardTableList,
  BoardTableRow,
} from "@/components/dashboard/board/board-table";
import { Switch } from "@/components/ui/switch";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { useTreasuryRequest } from "../../hooks/useTreasuryRequest";
import { currencyName, currencySymbol } from "./utils/currencyLabel";

const COLUMNS = "1.4fr 90px 90px";
const HEADERS = ["Moneda", "Símbolo", "Habilitada"];

const treasuryCurrenciesCardSettingsPage = {
  card: cn("flex flex-col gap-1 p-5"),
  name: cn("flex min-w-0 flex-col gap-0.5"),
  nameText: cn("font-bold"),
  code: cn("text-[12.5px] text-[var(--tinta-apagada)]"),
};

interface TreasuryCurrenciesCardProps {
  currencies: TreasuryCurrenciesDto;
}

/** Which currencies the church uses; accounts and movements are denominated in these. */
export function TreasuryCurrenciesCard({ currencies }: TreasuryCurrenciesCardProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  const canEdit = can(access, PERMISSIONS.settings.edit);

  const toggle = (code: string, enabled: boolean) => {
    const next = currencies.available.filter((candidate) =>
      candidate === code ? enabled : currencies.enabled.includes(candidate),
    );
    return run(
      () => treasuryApiClient.treasury.currencies.$put({ json: { enabled: next } }),
      enabled ? `${code} habilitada` : `${code} deshabilitada`,
    );
  };

  return (
    <BoardCard className={treasuryCurrenciesCardSettingsPage.card}>
      <BoardCardHeader
        subtitle="Las cuentas y los movimientos se llevan en estas monedas. No hay conversión entre ellas."
        title="Monedas"
      />
      <BoardTableHead columns={COLUMNS} labels={HEADERS} />
      <BoardTableList>
        {currencies.available.map((code) => {
          const enabled = currencies.enabled.includes(code);
          const isLast = enabled && currencies.enabled.length === 1;
          return (
            <BoardTableRow columns={COLUMNS} key={code}>
              <div className={treasuryCurrenciesCardSettingsPage.name}>
                <span className={treasuryCurrenciesCardSettingsPage.nameText}>
                  {currencyName(code)}
                </span>
                <span className={treasuryCurrenciesCardSettingsPage.code}>{code}</span>
              </div>
              <span>{currencySymbol(code)}</span>
              <Switch
                aria-label={`${enabled ? "Deshabilitar" : "Habilitar"} ${currencyName(code)}`}
                checked={enabled}
                disabled={!canEdit || busy || isLast}
                onCheckedChange={(checked) => void toggle(code, checked)}
              />
            </BoardTableRow>
          );
        })}
      </BoardTableList>
    </BoardCard>
  );
}
