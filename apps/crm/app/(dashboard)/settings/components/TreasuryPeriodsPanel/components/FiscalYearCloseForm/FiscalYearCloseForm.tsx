"use client";

import { FISCAL_YEAR_MINUTES_MAX_LENGTH } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import {
  BoardFormFooter,
  BoardFormSection,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryPeriodsApiClient } from "@/lib/api/treasuryPeriodsApiClient";
import { cn } from "@/lib/utils";
import {
  EMPTY_FISCAL_YEAR_VALUES,
  type FiscalYearFormValues,
  hasFiscalYearErrors,
  toCloseFiscalYearBody,
  validateFiscalYearForm,
} from "../../utils/periodForms";

const fiscalYearCloseFormSettingsPage = {
  container: cn("flex flex-col gap-3.5"),
  warning: cn(
    "rounded-[18px] bg-[var(--oro-50)] px-4 py-3.5 text-[13px] leading-normal text-[var(--tinta-suave)]",
  ),
};

interface FiscalYearCloseFormProps {
  year: number;
  /** The treasury's current day (`YYYY-MM-DD`): the assembly cannot be after it. */
  today: string;
  onDone: () => void;
}

/** Records that the assembly approved the balance of the year: the date and the minutes (D-69). */
export function FiscalYearCloseForm({ year, today, onDone }: FiscalYearCloseFormProps) {
  const { busy, run } = useTreasuryRequest();
  const [values, setValues] = useState<FiscalYearFormValues>(EMPTY_FISCAL_YEAR_VALUES);
  const [showErrors, setShowErrors] = useState(false);
  const errors = validateFiscalYearForm(values, today);
  const set = (field: keyof FiscalYearFormValues) => (value: string) =>
    setValues((previous) => ({ ...previous, [field]: value }));

  async function submit(): Promise<void> {
    if (hasFiscalYearErrors(errors)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    const response = await run(
      () =>
        treasuryPeriodsApiClient.treasury["fiscal-years"][":year"].close.$post({
          param: { year: String(year) },
          json: toCloseFiscalYearBody(values),
        }),
      `Ejercicio ${year} cerrado`,
    );
    if (response) onDone();
  }

  return (
    <form
      className={fiscalYearCloseFormSettingsPage.container}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <BoardFormSection>
        <p className={fiscalYearCloseFormSettingsPage.warning} role="alert">
          El cierre del ejercicio {year} es definitivo: sus meses ya no se pueden reabrir ni
          modificar.
        </p>
        <BoardDateInput
          error={showErrors ? errors.assemblyDate : undefined}
          hint="El día en que la asamblea aprobó el balance."
          id="treasury-fiscal-year-assembly-date"
          label="Fecha de la asamblea"
          onValueChange={set("assemblyDate")}
          value={values.assemblyDate}
        />
        <BoardInput
          error={showErrors ? errors.minutesReference : undefined}
          hint="Número o referencia del acta que lo registra."
          id="treasury-fiscal-year-minutes"
          label="Acta de la asamblea"
          maxLength={FISCAL_YEAR_MINUTES_MAX_LENGTH}
          onChange={(event) => set("minutesReference")(event.target.value)}
          value={values.minutesReference}
        />
      </BoardFormSection>
      <BoardFormFooter>
        <BoardButton disabled={busy} onClick={onDone} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton disabled={busy} type="submit" variant="primary">
          {busy ? "Cerrando…" : "Cerrar ejercicio"}
        </BoardButton>
      </BoardFormFooter>
    </form>
  );
}
