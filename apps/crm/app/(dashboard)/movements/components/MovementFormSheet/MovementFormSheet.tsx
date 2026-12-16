"use client";

import type { MovementDetailDto } from "@ancla/contracts";
import { BoardFormSheet } from "@/components/dashboard/board/board-form-sheet";
import type { MovementsLookups } from "../../types";
import type { CreateMovementFormValues } from "../../utils/createMovementForm";
import { MovementCreateForm } from "./components/MovementCreateForm";
import { MovementEditForm } from "./components/MovementEditForm";

/** What the panel is for: a new entry (with its starting values) or the edit of an open one. */
export type MovementFormMode =
  | { type: "create"; initialValues: CreateMovementFormValues; title: string }
  | { type: "edit"; detail: MovementDetailDto };

interface MovementFormSheetProps {
  /** `null` keeps the panel closed. */
  mode: MovementFormMode | null;
  lookups: MovementsLookups;
  onClose: () => void;
}

const CREATE_DESCRIPTION =
  "El saldo cambia desde la fecha de la operación. Un egreso sin presupuesto aprobado espera los votos de la directiva.";

/** The create/edit surface of the cash book: a side panel, so the list stays where it is. */
export function MovementFormSheet({ mode, lookups, onClose }: MovementFormSheetProps) {
  return (
    <BoardFormSheet
      description={mode?.type === "create" ? CREATE_DESCRIPTION : undefined}
      onClose={onClose}
      open={mode !== null}
      title={mode?.type === "edit" ? `Editar ${mode.detail.code}` : (mode?.title ?? "")}
      width="wide"
    >
      {mode?.type === "create" ? (
        <MovementCreateForm initialValues={mode.initialValues} lookups={lookups} onDone={onClose} />
      ) : null}
      {mode?.type === "edit" ? (
        <MovementEditForm
          detail={mode.detail}
          key={`${mode.detail.id}-${mode.detail.version}`}
          lookups={lookups}
          onDone={onClose}
        />
      ) : null}
    </BoardFormSheet>
  );
}
