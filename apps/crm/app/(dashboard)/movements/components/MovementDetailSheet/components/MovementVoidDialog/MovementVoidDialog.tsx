"use client";

import {
  MOVEMENT_REASON_MAX_LENGTH,
  MOVEMENT_REASON_MIN_LENGTH,
  type MovementDetailDto,
} from "@ancla/contracts";
import { Ban } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardTextarea } from "@/components/dashboard/board/board-form";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { cn } from "@/lib/utils";

const movementVoidDialogMovementsPage = {
  icon: cn("size-4"),
  bubbleIcon: cn("size-6"),
};

interface MovementVoidDialogProps {
  detail: MovementDetailDto;
}

function describeConsequence(detail: MovementDetailDto): string {
  if (detail.status === "pending_approval") {
    return "El egreso sale de la lista de pendientes. Como nunca sumó al saldo, no genera contra-asiento.";
  }
  if (detail.transferGroupId) {
    return "Se anulan las dos patas de la transferencia con sus contra-asientos. El movimiento original se conserva.";
  }
  return "Se registra un contra-asiento que deja el saldo como estaba. El movimiento original se conserva.";
}

/** Voids an entry with a reason (D-04): it is never deleted, it gets a counter-entry. */
export function MovementVoidDialog({ detail }: MovementVoidDialogProps) {
  const { busy, run } = useTreasuryRequest();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const validReason = reason.trim().length >= MOVEMENT_REASON_MIN_LENGTH;

  return (
    <BoardConfirmDialog
      confirmDisabled={!validReason}
      confirmIcon={<Ban aria-hidden="true" className={movementVoidDialogMovementsPage.icon} />}
      confirmLabel="Anular movimiento"
      description={`${detail.code} · ${detail.concept}. ${describeConsequence(detail)}`}
      icon={<Ban aria-hidden="true" className={movementVoidDialogMovementsPage.bubbleIcon} />}
      onConfirm={() =>
        void run(
          () =>
            treasuryApiClient.treasury.movements[":id"].void.$post({
              param: { id: detail.id },
              json: { version: detail.version, reason: reason.trim() },
            }),
          "Movimiento anulado",
        )
      }
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
      open={open}
      title="¿Anular este movimiento?"
      trigger={
        <BoardButton disabled={busy} variant="outline">
          <Ban aria-hidden="true" className={movementVoidDialogMovementsPage.icon} />
          Anular
        </BoardButton>
      }
    >
      <BoardTextarea
        hint={`Obligatorio: al menos ${MOVEMENT_REASON_MIN_LENGTH} letras. Queda a la vista de todos.`}
        id="movement-void-reason"
        label="Motivo de la anulación"
        maxLength={MOVEMENT_REASON_MAX_LENGTH}
        onChange={(event) => setReason(event.target.value)}
        value={reason}
      />
    </BoardConfirmDialog>
  );
}
