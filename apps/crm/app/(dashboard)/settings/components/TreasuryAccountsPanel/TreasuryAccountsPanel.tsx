"use client";

import { type BankDto, PERMISSIONS, type TreasuryAccountDto } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { useTreasuryRequest } from "../../hooks/useTreasuryRequest";
import { TreasuryAccountForm } from "./components/TreasuryAccountForm";
import { TreasuryAccountRow } from "./components/TreasuryAccountRow";

const COLUMNS = "1.6fr 1fr 70px 1.1fr 100px 96px";
const HEADERS = ["Cuenta", "Titular", "Moneda", "Saldo inicial", "Estado", ""];
const NEW_ACCOUNT = "new";

const treasuryAccountsPanelSettingsPage = {
  card: cn("flex flex-col gap-1 p-5"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
  icon: cn("size-4"),
};

interface TreasuryAccountsPanelProps {
  accounts: TreasuryAccountDto[];
  banks: BankDto[];
  /** Currencies the church has enabled: the ones a new account can use. */
  currencies: string[];
}

/** The treasury accounts: cash box, safe and bank accounts, created and edited in a side panel. */
export function TreasuryAccountsPanel({ accounts, banks, currencies }: TreasuryAccountsPanelProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  // `null` = closed, `NEW_ACCOUNT` = creating, otherwise the id of the account being edited.
  const [editing, setEditing] = useState<string | null>(null);
  const canCreate = can(access, PERMISSIONS.accounts.create);
  const canEdit = can(access, PERMISSIONS.accounts.edit);
  const canArchive = can(access, PERMISSIONS.accounts.delete);
  const editingAccount = accounts.find((account) => account.id === editing);
  const close = () => setEditing(null);

  const setArchived = (account: TreasuryAccountDto, archived: boolean) =>
    run(
      () =>
        treasuryApiClient.treasury.accounts[":id"][archived ? "archive" : "unarchive"].$post({
          param: { id: account.id },
          json: { version: account.version },
        }),
      archived ? "Cuenta archivada" : "Cuenta restaurada",
    );

  return (
    <BoardCard className={treasuryAccountsPanelSettingsPage.card}>
      <BoardCardHeader
        action={
          canCreate ? (
            <BoardButton
              disabled={currencies.length === 0}
              onClick={() => setEditing(NEW_ACCOUNT)}
              size="sm"
              variant="soft"
            >
              <Plus aria-hidden="true" className={treasuryAccountsPanelSettingsPage.icon} />
              Agregar
            </BoardButton>
          ) : null
        }
        subtitle="Efectivo, caja fuerte y cuentas bancarias donde está el dinero de la iglesia"
        title="Cuentas"
      />
      {accounts.length === 0 ? (
        <p className={treasuryAccountsPanelSettingsPage.empty}>Todavía no hay cuentas.</p>
      ) : (
        <>
          <BoardTableHead columns={COLUMNS} labels={HEADERS} />
          <BoardTableList>
            {accounts.map((account) => (
              <TreasuryAccountRow
                account={account}
                canArchive={canArchive}
                canEdit={canEdit}
                columns={COLUMNS}
                disabled={busy}
                key={account.id}
                onArchive={() => void setArchived(account, true)}
                onEdit={() => setEditing(account.id)}
                onRestore={() => void setArchived(account, false)}
              />
            ))}
          </BoardTableList>
        </>
      )}
      <BoardFormSheet
        description="El tipo y la moneda no se cambian una vez creada."
        onClose={close}
        open={editing !== null}
        title={editing === NEW_ACCOUNT ? "Nueva cuenta" : "Editar cuenta"}
      >
        {editing === NEW_ACCOUNT ? (
          <TreasuryAccountForm
            account={null}
            banks={banks}
            currencies={currencies}
            onDone={close}
          />
        ) : null}
        {editingAccount ? (
          <TreasuryAccountForm
            account={editingAccount}
            banks={banks}
            currencies={currencies}
            key={`${editingAccount.id}-${editingAccount.version}`}
            onDone={close}
          />
        ) : null}
      </BoardFormSheet>
    </BoardCard>
  );
}
