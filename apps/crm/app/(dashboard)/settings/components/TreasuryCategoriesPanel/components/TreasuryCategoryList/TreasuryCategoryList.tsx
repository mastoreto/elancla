"use client";

import type { TreasuryCategoryDto, TreasuryCategoryTypeValue } from "@ancla/contracts";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, PencilLine, Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import {
  BoardTableHead,
  BoardTableList,
  BoardTableRow,
} from "@/components/dashboard/board/board-table";
import { RowIconButton, rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { cn } from "@/lib/utils";
import { CATEGORY_TYPE_LABELS } from "../../../../data/treasury-labels";
import type { MoveDirection } from "../../utils/moveCategory";

const COLUMNS = "1.6fr 100px 100px 150px";
const HEADERS = ["Rubro", "Código", "Estado", ""];

const treasuryCategoryListSettingsPage = {
  card: cn("flex flex-col gap-1 p-5"),
  name: cn("font-bold"),
  status: cn("w-fit"),
  actions: cn("flex justify-end gap-1.5"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
  icon: cn("size-3.5"),
  buttonIcon: cn("size-4"),
  bubbleIcon: cn("size-6"),
};

const SUBTITLES: Record<TreasuryCategoryTypeValue, string> = {
  income: "Dónde se clasifica lo que entra: diezmos, ofrendas, donaciones…",
  expense: "Dónde se clasifica lo que sale: servicios, ayuda social, mantenimiento…",
};

interface TreasuryCategoryListProps {
  type: TreasuryCategoryTypeValue;
  /** Active ones first, in their order; archived ones last. */
  categories: TreasuryCategoryDto[];
  canCreate: boolean;
  canEdit: boolean;
  canArchive: boolean;
  disabled: boolean;
  onAdd: () => void;
  onEdit: (category: TreasuryCategoryDto) => void;
  onMove: (category: TreasuryCategoryDto, direction: MoveDirection) => void;
  onArchive: (category: TreasuryCategoryDto) => void;
  onRestore: (category: TreasuryCategoryDto) => void;
}

/** The categories of one type: ordered, with the actions the permissions allow. */
export function TreasuryCategoryList({
  type,
  categories,
  canCreate,
  canEdit,
  canArchive,
  disabled,
  onAdd,
  onEdit,
  onMove,
  onArchive,
  onRestore,
}: TreasuryCategoryListProps) {
  const active = categories.filter((category) => category.archivedAt === null);

  return (
    <BoardCard className={treasuryCategoryListSettingsPage.card}>
      <BoardCardHeader
        action={
          canCreate ? (
            <BoardButton onClick={onAdd} size="sm" variant="soft">
              <Plus aria-hidden="true" className={treasuryCategoryListSettingsPage.buttonIcon} />
              Agregar
            </BoardButton>
          ) : null
        }
        subtitle={SUBTITLES[type]}
        title={`Rubros de ${CATEGORY_TYPE_LABELS[type].toLowerCase()}`}
      />
      {categories.length === 0 ? (
        <p className={treasuryCategoryListSettingsPage.empty}>Todavía no hay rubros.</p>
      ) : (
        <>
          <BoardTableHead columns={COLUMNS} labels={HEADERS} />
          <BoardTableList>
            {categories.map((category) => {
              const archived = category.archivedAt !== null;
              const position = active.findIndex((candidate) => candidate.id === category.id);
              return (
                <BoardTableRow columns={COLUMNS} key={category.id}>
                  <span className={treasuryCategoryListSettingsPage.name}>{category.name}</span>
                  <span>{category.code ?? "—"}</span>
                  <StatusPill
                    className={treasuryCategoryListSettingsPage.status}
                    tone={archived ? "ink" : "green"}
                  >
                    {archived ? "Archivado" : "Activo"}
                  </StatusPill>
                  <div className={treasuryCategoryListSettingsPage.actions}>
                    {canEdit && !archived && position > 0 ? (
                      <RowIconButton
                        label={`Subir ${category.name}`}
                        onClick={() => onMove(category, "up")}
                      >
                        <ArrowUp
                          aria-hidden="true"
                          className={treasuryCategoryListSettingsPage.icon}
                        />
                      </RowIconButton>
                    ) : null}
                    {canEdit && !archived && position < active.length - 1 ? (
                      <RowIconButton
                        label={`Bajar ${category.name}`}
                        onClick={() => onMove(category, "down")}
                      >
                        <ArrowDown
                          aria-hidden="true"
                          className={treasuryCategoryListSettingsPage.icon}
                        />
                      </RowIconButton>
                    ) : null}
                    {canEdit && !archived ? (
                      <RowIconButton
                        label={`Editar ${category.name}`}
                        onClick={() => onEdit(category)}
                      >
                        <PencilLine
                          aria-hidden="true"
                          className={treasuryCategoryListSettingsPage.icon}
                        />
                      </RowIconButton>
                    ) : null}
                    {canEdit && archived ? (
                      <RowIconButton
                        label={`Restaurar ${category.name}`}
                        onClick={() => onRestore(category)}
                      >
                        <ArchiveRestore
                          aria-hidden="true"
                          className={treasuryCategoryListSettingsPage.icon}
                        />
                      </RowIconButton>
                    ) : null}
                    {canArchive && !archived ? (
                      <BoardConfirmDialog
                        confirmIcon={
                          <Archive
                            aria-hidden="true"
                            className={treasuryCategoryListSettingsPage.buttonIcon}
                          />
                        }
                        confirmLabel="Archivar"
                        description={`«${category.name}» deja de ofrecerse en los movimientos nuevos. Los movimientos que ya lo usan lo conservan y se puede restaurar.`}
                        icon={
                          <Archive
                            aria-hidden="true"
                            className={treasuryCategoryListSettingsPage.bubbleIcon}
                          />
                        }
                        onConfirm={() => onArchive(category)}
                        title="¿Archivar este rubro?"
                        trigger={
                          <button
                            aria-label={`Archivar ${category.name}`}
                            className={rowIconButtonClass}
                            disabled={disabled}
                            type="button"
                          >
                            <Archive
                              aria-hidden="true"
                              className={treasuryCategoryListSettingsPage.icon}
                            />
                          </button>
                        }
                      />
                    ) : null}
                  </div>
                </BoardTableRow>
              );
            })}
          </BoardTableList>
        </>
      )}
    </BoardCard>
  );
}
