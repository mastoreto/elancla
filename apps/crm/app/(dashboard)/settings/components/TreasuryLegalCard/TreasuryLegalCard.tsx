"use client";

import { PERMISSIONS, type TreasuryLegalDto } from "@ancla/contracts";
import { Check } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardFormRow, BoardInput } from "@/components/dashboard/board/board-form";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { useTreasuryRequest } from "../../hooks/useTreasuryRequest";

const treasuryLegalCardSettingsPage = {
  fields: cn("flex flex-col gap-3.5"),
  footer: cn("flex justify-end"),
  icon: cn("size-4"),
};

interface LegalFormValues {
  legalName: string;
  taxId: string;
  legalPersonhoodNumber: string;
  legalAddress: string;
}

function toFormValues(legal: TreasuryLegalDto): LegalFormValues {
  return {
    legalName: legal.legalName ?? "",
    taxId: legal.taxId ?? "",
    legalPersonhoodNumber: legal.legalPersonhoodNumber ?? "",
    legalAddress: legal.legalAddress ?? "",
  };
}

/** An empty text clears the field on the API side. */
function toBody(values: LegalFormValues): TreasuryLegalDto {
  return {
    legalName: values.legalName.trim() || null,
    taxId: values.taxId.trim() || null,
    legalPersonhoodNumber: values.legalPersonhoodNumber.trim() || null,
    legalAddress: values.legalAddress.trim() || null,
  };
}

interface TreasuryLegalCardProps {
  legal: TreasuryLegalDto;
}

/** The legal data printed in the header of every treasury document (D-69). */
export function TreasuryLegalCard({ legal }: TreasuryLegalCardProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  const [values, setValues] = useState(() => toFormValues(legal));
  const canEdit = can(access, PERMISSIONS.settings.edit);
  const set = (field: keyof LegalFormValues) => (value: string) =>
    setValues((previous) => ({ ...previous, [field]: value }));

  const save = () =>
    run(
      () => treasuryApiClient.treasury.legal.$patch({ json: toBody(values) }),
      "Datos legales guardados",
    );

  return (
    <BoardCard>
      <BoardCardHeader
        subtitle="Aparecen en el encabezado del libro de tesorería y de los comprobantes"
        title="Datos legales"
      />
      <form
        className={treasuryLegalCardSettingsPage.fields}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <BoardInput
          disabled={!canEdit}
          id="legal-name"
          label="Nombre legal"
          onChange={(event) => set("legalName")(event.target.value)}
          value={values.legalName}
        />
        <BoardFormRow>
          <BoardInput
            disabled={!canEdit}
            hint="Se guarda sin puntos ni guiones."
            id="legal-tax-id"
            label="RUT"
            onChange={(event) => set("taxId")(event.target.value)}
            value={values.taxId}
          />
          <BoardInput
            disabled={!canEdit}
            id="legal-personhood-number"
            label="Número de personería"
            onChange={(event) => set("legalPersonhoodNumber")(event.target.value)}
            value={values.legalPersonhoodNumber}
          />
        </BoardFormRow>
        <BoardInput
          disabled={!canEdit}
          id="legal-address"
          label="Domicilio legal"
          onChange={(event) => set("legalAddress")(event.target.value)}
          value={values.legalAddress}
        />
        {canEdit ? (
          <div className={treasuryLegalCardSettingsPage.footer}>
            <BoardButton disabled={busy} type="submit" variant="primary">
              <Check aria-hidden="true" className={treasuryLegalCardSettingsPage.icon} />
              {busy ? "Guardando…" : "Guardar datos legales"}
            </BoardButton>
          </div>
        ) : null}
      </form>
    </BoardCard>
  );
}
