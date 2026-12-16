"use client";

import { PERMISSIONS, type PeriodListDto } from "@ancla/contracts";
import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardSelect } from "@/components/dashboard/board/board-form";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { FiscalYearBanner } from "./components/FiscalYearBanner";
import { FiscalYearCloseForm } from "./components/FiscalYearCloseForm";
import { PeriodCloseForm } from "./components/PeriodCloseForm";
import { PeriodRow } from "./components/PeriodRow";
import { monthLabel } from "./utils/monthLabel";
import { canCloseFiscalYear, periodActionOf, yearOptions } from "./utils/periodRules";

const COLUMNS = "1.6fr 110px 1.2fr 56px";
const HEADERS = ["Mes", "Estado", "Caja al cierre", ""];

const treasuryPeriodsPanelSettingsPage = {
  card: cn("flex flex-col gap-3.5 p-5"),
  year: cn("max-w-48"),
  icon: cn("size-4"),
};

/** What the side panel is doing: closing a month, closing the year, or nothing. */
type PanelState = { kind: "closed" } | { kind: "month"; month: number } | { kind: "year" };

interface TreasuryPeriodsPanelProps {
  list: PeriodListDto;
  /** The treasury's start date (`YYYY-MM-DD`): months before it have nothing to close. */
  startDate: string;
  /** The treasury's current day (`YYYY-MM-DD`). */
  today: string;
}

/** The months of a year with their state, the month close and the year close the assembly approves. */
export function TreasuryPeriodsPanel({ list, startDate, today }: TreasuryPeriodsPanelProps) {
  const access = useAccess();
  const router = useRouter();
  const [panel, setPanel] = useState<PanelState>({ kind: "closed" });
  const mayClose = can(access, PERMISSIONS.periods.close);
  const mayReopen = can(access, PERMISSIONS.periods.reopen);
  const mayCloseYear = can(access, PERMISSIONS.periods.closeYear);
  const fiscalYearClosed = list.fiscalYearClose !== null;
  const showCloseYear = canCloseFiscalYear({ list, startDate, mayCloseYear });
  const closingMonth =
    panel.kind === "month" ? list.periods.find((period) => period.month === panel.month) : null;
  const close = () => setPanel({ kind: "closed" });
  const years = yearOptions(startDate, today);
  const yearChoices = (years.includes(list.year) ? years : [list.year, ...years]).map((year) => ({
    value: String(year),
    label: String(year),
  }));

  return (
    <BoardCard className={treasuryPeriodsPanelSettingsPage.card}>
      <BoardCardHeader
        action={
          showCloseYear ? (
            <BoardButton onClick={() => setPanel({ kind: "year" })} size="sm" variant="soft">
              <Lock aria-hidden="true" className={treasuryPeriodsPanelSettingsPage.icon} />
              Cerrar ejercicio
            </BoardButton>
          ) : null
        }
        subtitle="Un mes cerrado no admite movimientos, ediciones, anulaciones ni votos con fecha de ese mes"
        title="Cierres"
      />
      <div className={treasuryPeriodsPanelSettingsPage.year}>
        <BoardSelect
          id="treasury-periods-year"
          label="Ejercicio"
          onValueChange={(year) =>
            router.push(`${getChurchRoutePath("settings")}?tab=treasury&year=${year}`, {
              scroll: false,
            })
          }
          options={yearChoices}
          value={String(list.year)}
        />
      </div>
      {list.fiscalYearClose ? <FiscalYearBanner close={list.fiscalYearClose} /> : null}
      <BoardTableHead columns={COLUMNS} labels={HEADERS} />
      <BoardTableList>
        {list.periods.map((period) => (
          <PeriodRow
            action={periodActionOf({
              period,
              today,
              startDate,
              fiscalYearClosed,
              mayClose,
              mayReopen,
            })}
            columns={COLUMNS}
            key={period.month}
            onClose={() => setPanel({ kind: "month", month: period.month })}
            period={period}
          />
        ))}
      </BoardTableList>
      <BoardFormSheet
        description="Revisa la caja antes de cerrar."
        onClose={close}
        open={closingMonth !== null && closingMonth !== undefined}
        title={closingMonth ? `Cerrar ${monthLabel(closingMonth.year, closingMonth.month)}` : ""}
      >
        {closingMonth ? (
          <PeriodCloseForm key={closingMonth.month} onDone={close} period={closingMonth} />
        ) : null}
      </BoardFormSheet>
      <BoardFormSheet
        description="La asamblea aprobó el balance del año."
        onClose={close}
        open={panel.kind === "year"}
        title={`Cerrar el ejercicio ${list.year}`}
      >
        {panel.kind === "year" ? (
          <FiscalYearCloseForm onDone={close} today={today} year={list.year} />
        ) : null}
      </BoardFormSheet>
    </BoardCard>
  );
}
