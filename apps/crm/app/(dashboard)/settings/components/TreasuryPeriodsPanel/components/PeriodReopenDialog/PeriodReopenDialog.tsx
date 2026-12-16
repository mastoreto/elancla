"use client";

import { PERIOD_NOTE_MAX_LENGTH, PERIOD_REASON_MIN_LENGTH, type PeriodDto } from "@ancla/contracts";
import { LockOpen } from "lucide-react";
import { useState } from "react";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { BoardTextarea } from "@/components/dashboard/board/board-form";
import { rowIconButtonClass } from "@/components/dashboard/board/row-icon-button";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryPeriodsApiClient } from "@/lib/api/treasuryPeriodsApiClient";
import { cn } from "@/lib/utils";
import { monthLabel } from "../../utils/monthLabel";
import { isReopenReasonValid, toReopenPeriodBody } from "../../utils/periodForms";

const periodReopenDialogSettingsPage = {
  icon: cn("size-3.5"),
  confirmIcon: cn("size-4"),
  bubbleIcon: cn("size-6"),
};

interface PeriodReopenDialogProps {
  period: PeriodDto;
}

/** Opens a closed month again with a reason that stays in the audit log (D-46). */
export function PeriodReopenDialog({ period }: PeriodReopenDialogProps) {
  const { busy, run } = useTreasuryRequest();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const label = monthLabel(period.year, period.month);

  return (
    <BoardConfirmDialog
      confirmDisabled={!isReopenReasonValid(reason)}
      confirmIcon={
        <LockOpen aria-hidden="true" className={periodReopenDialogSettingsPage.confirmIcon} />
      }
      confirmLabel="Reabrir mes"
      description={`${label} vuelve a admitir movimientos, ediciones, anulaciones y votos. Cuando termines, ciérralo de nuevo.`}
      icon={<LockOpen aria-hidden="true" className={periodReopenDialogSettingsPage.bubbleIcon} />}
      notice="La reapertura y su motivo quedan registrados en la auditoría."
      onConfirm={() =>
        void run(
          () =>
            treasuryPeriodsApiClient.treasury.periods[":year"][":month"].reopen.$post({
              param: { year: String(period.year), month: String(period.month) },
              json: toReopenPeriodBody(reason),
            }),
          `${label} reabierto`,
        )
      }
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
      open={open}
      title="¿Reabrir este mes?"
      trigger={
        <button
          aria-label={`Reabrir ${label}`}
          className={rowIconButtonClass}
          disabled={busy}
          type="button"
        >
          <LockOpen aria-hidden="true" className={periodReopenDialogSettingsPage.icon} />
        </button>
      }
    >
      <BoardTextarea
        hint={`Obligatorio: al menos ${PERIOD_REASON_MIN_LENGTH} letras.`}
        id={`treasury-period-reopen-reason-${period.year}-${period.month}`}
        label="Motivo de la reapertura"
        maxLength={PERIOD_NOTE_MAX_LENGTH}
        onChange={(event) => setReason(event.target.value)}
        value={reason}
      />
    </BoardConfirmDialog>
  );
}
