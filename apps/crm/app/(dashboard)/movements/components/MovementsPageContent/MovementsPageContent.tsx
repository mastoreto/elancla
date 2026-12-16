"use client";

import { PERMISSIONS } from "@ancla/contracts";
import { FileWarning, Landmark, Plus, Printer } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { ledgerPrintHref, pendingDocumentsPrintHref } from "@/lib/treasury/treasuryPrintHrefs";
import { cn } from "@/lib/utils";
import { useMovementsNavigation } from "../../hooks/useMovementsNavigation";
import type { MovementsPageData } from "../../types";
import {
  computeRunningBalances,
  depositValues,
  emptyCreateValues,
  generalFundIdOf,
} from "../../utils";
import { MovementDetailSheet } from "../MovementDetailSheet";
import { type MovementFormMode, MovementFormSheet } from "../MovementFormSheet";
import { MovementsTable } from "../MovementsTable";
import { MovementsToolbar } from "../MovementsToolbar";
import { MovementsTotals } from "../MovementsTotals";

const movementsPageContentMovementsPage = {
  page: cn("flex flex-col gap-5"),
  header: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  actions: cn("flex shrink-0 flex-wrap gap-2.5"),
  actionIcon: cn("size-4"),
  card: cn("flex flex-col gap-1 p-5"),
  busy: cn("opacity-60 transition-opacity"),
  more: cn("flex justify-center pt-3"),
  noAccounts: cn("rounded-[22px] bg-[var(--oro-50)] p-4 text-[13.5px] text-[var(--tinta-suave)]"),
};

interface MovementsPageContentProps {
  data: MovementsPageData;
}

/** The cash book: list with filters and totals, the detail of one entry and the forms. */
export function MovementsPageContent({ data }: MovementsPageContentProps) {
  const {
    view,
    items,
    totals,
    hasMore,
    lookups,
    detail,
    runningBalance,
    currentUserId,
    closedPeriods,
    today,
  } = data;
  const access = useAccess();
  const navigation = useMovementsNavigation(view);
  const [form, setForm] = useState<MovementFormMode | null>(null);
  const generalFundId = generalFundIdOf(lookups.funds);
  const activeAccounts = lookups.accounts.filter((account) => account.archivedAt === null);
  const formContext = { accounts: activeAccounts, generalFundId, today };
  const deposit = depositValues(formContext);
  const filtered = Object.values(view.filters).some((value) => value !== undefined);
  const balances = runningBalance
    ? computeRunningBalances({
        items,
        anchorBalance: runningBalance.balance,
        anchorDate: runningBalance.date,
      })
    : null;
  const mayCreate = can(access, PERMISSIONS.movements.create);
  const mayExport = can(access, PERMISSIONS.reports.export);

  return (
    <div className={movementsPageContentMovementsPage.page}>
      <div className={movementsPageContentMovementsPage.header}>
        <p className={movementsPageContentMovementsPage.description}>
          El libro de tesorería: cada ingreso, egreso y transferencia de las cuentas de la iglesia,
          con su comprobante.
        </p>
        <div className={movementsPageContentMovementsPage.actions}>
          {mayExport ? (
            <>
              <BoardButton
                href={ledgerPrintHref({ ...view.filters })}
                prefetch={false}
                variant="outline"
              >
                <Printer
                  aria-hidden="true"
                  className={movementsPageContentMovementsPage.actionIcon}
                />
                Imprimir libro
              </BoardButton>
              <BoardButton href={pendingDocumentsPrintHref()} prefetch={false} variant="outline">
                <FileWarning
                  aria-hidden="true"
                  className={movementsPageContentMovementsPage.actionIcon}
                />
                Respaldos pendientes
              </BoardButton>
            </>
          ) : null}
          {mayCreate ? (
            <>
              <BoardButton
                disabled={deposit === null}
                onClick={() =>
                  deposit &&
                  setForm({ type: "create", initialValues: deposit, title: "Depositar efectivo" })
                }
                variant="outline"
              >
                <Landmark
                  aria-hidden="true"
                  className={movementsPageContentMovementsPage.actionIcon}
                />
                Depositar
              </BoardButton>
              <BoardButton
                disabled={activeAccounts.length === 0}
                onClick={() =>
                  setForm({
                    type: "create",
                    initialValues: emptyCreateValues(formContext),
                    title: "Nuevo movimiento",
                  })
                }
                variant="primary"
              >
                <Plus aria-hidden="true" className={movementsPageContentMovementsPage.actionIcon} />
                Nuevo movimiento
              </BoardButton>
            </>
          ) : null}
        </div>
      </div>

      {activeAccounts.length === 0 ? (
        <p className={movementsPageContentMovementsPage.noAccounts}>
          Todavía no hay cuentas. Créalas en Configuración para registrar movimientos.
        </p>
      ) : null}

      <MovementsToolbar
        lookups={lookups}
        onClear={navigation.clearFilters}
        onFilterChange={navigation.setFilters}
        view={view}
      />
      <MovementsTotals totals={totals} />

      <BoardCard
        aria-busy={navigation.pending}
        className={cn(
          movementsPageContentMovementsPage.card,
          navigation.pending && movementsPageContentMovementsPage.busy,
        )}
      >
        <MovementsTable
          balances={balances}
          closedPeriods={closedPeriods}
          filtered={filtered}
          generalFundId={generalFundId}
          items={items}
          view={view}
        />
        {hasMore ? (
          <div className={movementsPageContentMovementsPage.more}>
            <BoardButton
              disabled={navigation.pending}
              onClick={navigation.showMore}
              variant="outline"
            >
              Ver más movimientos
            </BoardButton>
          </div>
        ) : null}
      </BoardCard>

      <MovementDetailSheet
        closedPeriods={closedPeriods}
        currentUserId={currentUserId}
        detail={form === null ? detail : null}
        generalFundId={generalFundId}
        lookups={lookups}
        onClose={navigation.closeDetail}
        onEdit={(movement) => setForm({ type: "edit", detail: movement })}
        view={view}
      />
      <MovementFormSheet lookups={lookups} mode={form} onClose={() => setForm(null)} />
    </div>
  );
}
