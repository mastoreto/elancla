"use client";

import {
  PERMISSIONS,
  TREASURY_CATEGORY_TYPES,
  type TreasuryCategoryDto,
  type TreasuryCategoryTypeValue,
} from "@ancla/contracts";
import { useState } from "react";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { useTreasuryRequest } from "../../hooks/useTreasuryRequest";
import { TreasuryCategoryForm } from "./components/TreasuryCategoryForm";
import { TreasuryCategoryList } from "./components/TreasuryCategoryList";
import { type MoveDirection, moveCategory } from "./utils/moveCategory";

const treasuryCategoriesPanelSettingsPage = {
  panel: cn("flex flex-col gap-5"),
};

/** `id` is `null` while creating. */
interface EditingCategory {
  type: TreasuryCategoryTypeValue;
  id: string | null;
}

interface TreasuryCategoriesPanelProps {
  /** Both types; the active ones of each in their order, the archived ones anywhere. */
  categories: TreasuryCategoryDto[];
}

/** Income and expense categories (rubros): created, renamed, reordered and archived. */
export function TreasuryCategoriesPanel({ categories }: TreasuryCategoriesPanelProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  const [editing, setEditing] = useState<EditingCategory | null>(null);
  const canCreate = can(access, PERMISSIONS.categories.create);
  const canEdit = can(access, PERMISSIONS.categories.edit);
  const canArchive = can(access, PERMISSIONS.categories.delete);
  const editingCategory = categories.find((category) => category.id === editing?.id);
  const close = () => setEditing(null);

  const ofType = (type: TreasuryCategoryTypeValue) => {
    const sameType = categories.filter((category) => category.type === type);
    const isActive = (category: TreasuryCategoryDto) => category.archivedAt === null;
    return [...sameType.filter(isActive), ...sameType.filter((category) => !isActive(category))];
  };

  const move = (category: TreasuryCategoryDto, direction: MoveDirection) => {
    const activeIds = ofType(category.type)
      .filter((candidate) => candidate.archivedAt === null)
      .map((candidate) => candidate.id);
    return run(
      () =>
        treasuryApiClient.treasury.categories.order.$put({
          json: { type: category.type, ids: moveCategory(activeIds, category.id, direction) },
        }),
      "Orden guardado",
    );
  };

  const setArchived = (category: TreasuryCategoryDto, archived: boolean) =>
    run(
      () =>
        treasuryApiClient.treasury.categories[":id"][archived ? "archive" : "unarchive"].$post({
          param: { id: category.id },
          json: { version: category.version },
        }),
      archived ? "Rubro archivado" : "Rubro restaurado",
    );

  return (
    <div className={treasuryCategoriesPanelSettingsPage.panel}>
      {TREASURY_CATEGORY_TYPES.map((type) => (
        <TreasuryCategoryList
          canArchive={canArchive}
          canCreate={canCreate}
          canEdit={canEdit}
          categories={ofType(type)}
          disabled={busy}
          key={type}
          onAdd={() => setEditing({ type, id: null })}
          onArchive={(category) => void setArchived(category, true)}
          onEdit={(category) => setEditing({ type, id: category.id })}
          onMove={(category, direction) => void move(category, direction)}
          onRestore={(category) => void setArchived(category, false)}
          type={type}
        />
      ))}
      <BoardFormSheet
        description="El tipo no se cambia una vez creado."
        onClose={close}
        open={editing !== null}
        title={editing?.id === null ? "Nuevo rubro" : "Editar rubro"}
      >
        {editing?.id === null ? (
          <TreasuryCategoryForm category={null} onDone={close} type={editing.type} />
        ) : null}
        {editing && editingCategory ? (
          <TreasuryCategoryForm
            category={editingCategory}
            key={`${editingCategory.id}-${editingCategory.version}`}
            onDone={close}
            type={editing.type}
          />
        ) : null}
      </BoardFormSheet>
    </div>
  );
}
