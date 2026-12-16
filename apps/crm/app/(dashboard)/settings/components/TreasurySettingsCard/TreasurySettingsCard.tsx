"use client";

import { PERMISSIONS, type TreasurySettingsDto } from "@ancla/contracts";
import { Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import { BoardFormRow, BoardInput } from "@/components/dashboard/board/board-form";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { useTreasuryRequest } from "../../hooks/useTreasuryRequest";
import {
  hasSettingsErrors,
  type SettingsFormValues,
  toSettingsFormValues,
  toUpdateSettingsBody,
  validateSettingsForm,
} from "./utils/settingsFormValues";

const treasurySettingsCardSettingsPage = {
  form: cn("flex flex-col gap-3.5"),
  footer: cn("flex justify-end"),
  icon: cn("size-4"),
};

interface TreasurySettingsCardProps {
  settings: TreasurySettingsDto;
}

/** Start date, board quorum and retention years: edited here, never in code (D-69). */
export function TreasurySettingsCard({ settings }: TreasurySettingsCardProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  const [values, setValues] = useState(() => toSettingsFormValues(settings));
  const [showErrors, setShowErrors] = useState(false);
  const canEdit = can(access, PERMISSIONS.settings.edit);
  const errors = validateSettingsForm(values);
  const set = (field: keyof SettingsFormValues) => (value: string) =>
    setValues((previous) => ({ ...previous, [field]: value }));

  async function save(): Promise<void> {
    if (hasSettingsErrors(errors)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    await run(
      () =>
        treasuryApiClient.treasury.settings.$patch({
          json: toUpdateSettingsBody(values, settings.version),
        }),
      "Parámetros de tesorería guardados",
    );
  }

  return (
    <BoardCard>
      <BoardCardHeader
        subtitle="Reglas de la tesorería que la directiva puede ajustar sin tocar el sistema"
        title="Parámetros de tesorería"
      />
      <form
        className={treasurySettingsCardSettingsPage.form}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <BoardDateInput
          disabled={!canEdit}
          error={showErrors ? errors.startDate : undefined}
          hint="El sistema arranca vacío ese día, con el saldo inicial de cada cuenta."
          id="treasury-start-date"
          label="Fecha de arranque"
          onValueChange={set("startDate")}
          value={values.startDate}
        />
        <BoardFormRow>
          <BoardInput
            disabled={!canEdit}
            error={showErrors ? errors.approvalQuorum : undefined}
            hint="Votos de la directiva que necesita un egreso sin presupuesto aprobado."
            id="treasury-approval-quorum"
            inputMode="numeric"
            label="Quórum de aprobación"
            onChange={(event) => set("approvalQuorum")(event.target.value)}
            value={values.approvalQuorum}
          />
          <BoardInput
            disabled={!canEdit}
            error={showErrors ? errors.retentionYears : undefined}
            hint="Nada se borra antes de 5 años."
            id="treasury-retention-years"
            inputMode="numeric"
            label="Años de conservación"
            onChange={(event) => set("retentionYears")(event.target.value)}
            value={values.retentionYears}
          />
        </BoardFormRow>
        {canEdit ? (
          <div className={treasurySettingsCardSettingsPage.footer}>
            <BoardButton disabled={busy} type="submit" variant="primary">
              <Check aria-hidden="true" className={treasurySettingsCardSettingsPage.icon} />
              {busy ? "Guardando…" : "Guardar parámetros"}
            </BoardButton>
          </div>
        ) : null}
      </form>
    </BoardCard>
  );
}
