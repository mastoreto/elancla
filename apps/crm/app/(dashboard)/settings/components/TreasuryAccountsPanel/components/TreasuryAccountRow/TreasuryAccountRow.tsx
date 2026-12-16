"use client";

import type { TreasuryAccountDto } from "@ancla/contracts";
import { Archive, ArchiveRestore, Banknote, Landmark, PencilLine, Vault } from "lucide-react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardTableRow } from "@/components/dashboard/board/board-table";
import { IconBubble } from "@/components/dashboard/board/icon-bubble";
import { RowIconButton, rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { ACCOUNT_KIND_LABELS } from "../../../../data/treasury-labels";
import { formatMoney } from "../../utils/formatMoney";

const KIND_ICONS = { cash: Banknote, safe: Vault, bank: Landmark } as const;

const treasuryAccountRowSettingsPage = {
  name: cn("flex min-w-0 items-center gap-3"),
  bubble: cn("size-[38px] shrink-0"),
  bubbleIcon: cn("size-6"),
  rowBubbleIcon: cn("size-[17px]"),
  text: cn("flex min-w-0 flex-col gap-0.5"),
  title: cn("truncate font-bold"),
  detail: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  amount: cn("tabular-nums"),
  status: cn("w-fit"),
  actions: cn("flex justify-end gap-1.5"),
  icon: cn("size-3.5"),
};

interface TreasuryAccountRowProps {
  account: TreasuryAccountDto;
  columns: string;
  canEdit: boolean;
  canArchive: boolean;
  disabled: boolean;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
}

/** One account of the list, with the actions its permissions allow. */
export function TreasuryAccountRow({
  account,
  columns,
  canEdit,
  canArchive,
  disabled,
  onEdit,
  onArchive,
  onRestore,
}: TreasuryAccountRowProps) {
  const Icon = KIND_ICONS[account.kind];
  const archived = account.archivedAt !== null;
  const detail = [account.bankName, account.number].filter(Boolean).join(" · ");

  return (
    <BoardTableRow columns={columns} data-testid={`treasury-account-row-${account.id}`}>
      <div className={treasuryAccountRowSettingsPage.name}>
        <IconBubble
          className={treasuryAccountRowSettingsPage.bubble}
          tone={archived ? "ink" : "rose"}
        >
          <Icon aria-hidden="true" className={treasuryAccountRowSettingsPage.rowBubbleIcon} />
        </IconBubble>
        <div className={treasuryAccountRowSettingsPage.text}>
          <span className={treasuryAccountRowSettingsPage.title}>{account.name}</span>
          <span className={treasuryAccountRowSettingsPage.detail}>
            {ACCOUNT_KIND_LABELS[account.kind]}
            {detail ? ` · ${detail}` : ""}
          </span>
        </div>
      </div>
      <span>{account.holder ?? "—"}</span>
      <span>{account.currency}</span>
      <span className={treasuryAccountRowSettingsPage.amount}>
        {formatMoney(account.openingBalance, account.currency)}
      </span>
      <StatusPill
        className={treasuryAccountRowSettingsPage.status}
        tone={archived ? "ink" : "green"}
      >
        {archived ? "Archivada" : "Activa"}
      </StatusPill>
      <div className={treasuryAccountRowSettingsPage.actions}>
        {canEdit && !archived ? (
          <RowIconButton label={`Editar ${account.name}`} onClick={onEdit}>
            <PencilLine aria-hidden="true" className={treasuryAccountRowSettingsPage.icon} />
          </RowIconButton>
        ) : null}
        {canEdit && archived ? (
          <RowIconButton label={`Restaurar ${account.name}`} onClick={onRestore}>
            <ArchiveRestore aria-hidden="true" className={treasuryAccountRowSettingsPage.icon} />
          </RowIconButton>
        ) : null}
        {canArchive && !archived ? (
          <BoardConfirmDialog
            confirmIcon={
              <Archive aria-hidden="true" className={treasuryAccountRowSettingsPage.icon} />
            }
            confirmLabel="Archivar"
            description={`«${account.name}» deja de estar disponible para nuevos movimientos. Su historia se conserva y se puede restaurar.`}
            icon={
              <Archive aria-hidden="true" className={treasuryAccountRowSettingsPage.bubbleIcon} />
            }
            onConfirm={onArchive}
            title="¿Archivar esta cuenta?"
            trigger={
              <button
                aria-label={`Archivar ${account.name}`}
                className={rowIconButtonClass}
                disabled={disabled}
                type="button"
              >
                <Archive aria-hidden="true" className={treasuryAccountRowSettingsPage.icon} />
              </button>
            }
          />
        ) : null}
      </div>
    </BoardTableRow>
  );
}
