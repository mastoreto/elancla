"use client";

import { PERIOD_NOTE_MAX_LENGTH, type PeriodDto } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormFooter,
  BoardFormSection,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryPeriodsApiClient } from "@/lib/api/treasuryPeriodsApiClient";
import { formatMoney } from "@/lib/treasury/formatMoney";
import { cn } from "@/lib/utils";
import { monthLabel } from "../../utils/monthLabel";
import { toClosePeriodBody, validatePendingDepositNote } from "../../utils/periodForms";
import { hasCashLeft } from "../../utils/periodRules";

const periodCloseFormSettingsPage = {
  container: cn("flex flex-col gap-3.5"),
  intro: cn("text-[14px] leading-normal text-[var(--tinta-suave)]"),
  cash: cn("flex flex-col gap-2 rounded-[18px] bg-secondary px-4 py-3.5"),
  cashTitle: cn("text-[13px] font-bold"),
  cashRow: cn("flex justify-between gap-3 text-sm tabular-nums"),
  cashEmpty: cn("text-sm text-[var(--tinta-apagada)]"),
  warning: cn(
    "rounded-[18px] bg-[var(--oro-50)] px-4 py-3.5 text-[13px] leading-normal text-[var(--tinta-suave)]",
  ),
  lock: cn("text-[13px] text-[var(--tinta-apagada)]"),
};

interface PeriodCloseFormProps {
  period: PeriodDto;
  onDone: () => void;
}

/** Closes a month that ended: shows what the cash held and asks for the pending deposit if any. */
export function PeriodCloseForm({ period, onDone }: PeriodCloseFormProps) {
  const { busy, run } = useTreasuryRequest();
  const [note, setNote] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const cashLeft = hasCashLeft(period.cashBalances);
  const noteError = validatePendingDepositNote(note, cashLeft);
  const label = monthLabel(period.year, period.month);

  async function submit(): Promise<void> {
    if (noteError) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    const response = await run(
      () =>
        treasuryPeriodsApiClient.treasury.periods[":year"][":month"].close.$post({
          param: { year: String(period.year), month: String(period.month) },
          json: toClosePeriodBody(note),
        }),
      `${label} cerrado`,
    );
    if (!response) return;
    onDone();
  }

  return (
    <form
      className={periodCloseFormSettingsPage.container}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <BoardFormSection>
        <p className={periodCloseFormSettingsPage.intro}>
          Al cerrar {label} no se registra, edita, anula ni vota nada con fecha de ese mes. Si hace
          falta, la directiva puede reabrirlo con un motivo.
        </p>
        <div className={periodCloseFormSettingsPage.cash} data-testid="period-close-cash">
          <span className={periodCloseFormSettingsPage.cashTitle}>
            Caja y caja fuerte al último día del mes
          </span>
          {period.cashBalances.length === 0 ? (
            <span className={periodCloseFormSettingsPage.cashEmpty}>Sin cuentas de efectivo.</span>
          ) : (
            period.cashBalances.map((entry) => (
              <span className={periodCloseFormSettingsPage.cashRow} key={entry.currency}>
                <span>{entry.currency}</span>
                <span>{formatMoney(entry.balance, entry.currency)}</span>
              </span>
            ))
          )}
        </div>
        {cashLeft ? (
          <>
            <p className={periodCloseFormSettingsPage.warning} role="alert">
              La caja no quedó en cero. Se puede cerrar igual, pero hay que dejar escrito qué
              ofrenda queda sin depositar.
            </p>
            <BoardTextarea
              error={showErrors ? noteError : undefined}
              hint="Por ejemplo: ofrenda del domingo 29, pendiente de depositar."
              id="treasury-period-pending-deposit"
              label="Ofrenda pendiente de depositar"
              maxLength={PERIOD_NOTE_MAX_LENGTH}
              onChange={(event) => setNote(event.target.value)}
              value={note}
            />
          </>
        ) : null}
      </BoardFormSection>
      <BoardFormFooter>
        <BoardButton disabled={busy} onClick={onDone} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton disabled={busy} type="submit" variant="primary">
          {busy ? "Cerrando…" : "Cerrar mes"}
        </BoardButton>
      </BoardFormFooter>
    </form>
  );
}
