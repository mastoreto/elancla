"use client";

import { type MovementDetailDto, PERMISSIONS } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormDivider,
  BoardFormFooter,
  BoardFormSection,
  BoardInput,
  BoardSelect,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { cn } from "@/lib/utils";
import { useInlineCategory } from "../../../../hooks/useInlineCategory";
import type { MovementsLookups } from "../../../../types";
import { hasFormErrors, NONE_OPTION } from "../../../../utils/createMovementForm";
import {
  type EditMovementFormValues,
  NOTHING_CHANGED,
  toEditValues,
  toUpdateMovementBody,
  validateEditValues,
} from "../../../../utils/editMovementForm";
import { fundOptions } from "../../../../utils/fundOptions";
import { isLedgerEntry } from "../../../../utils/movementRules";
import { CategoryField } from "../CategoryField";
import { DocumentFields } from "../DocumentFields";

const movementEditFormMovementsPage = {
  container: cn("flex flex-col gap-4"),
  fixed: cn("rounded-2xl bg-secondary px-4 py-3 text-[13px] text-[var(--tinta-suave)]"),
};

interface MovementEditFormProps {
  detail: MovementDetailDto;
  lookups: MovementsLookups;
  onDone: () => void;
}

/**
 * Edits the descriptive part of an entry with a reason (RF-05); the previous state is kept as a
 * revision. Amount, account, currency and date are not here: void it and register it again.
 */
export function MovementEditForm({ detail, lookups, onDone }: MovementEditFormProps) {
  const access = useAccess();
  const { busy, run } = useTreasuryRequest();
  const [values, setValues] = useState(() => toEditValues(detail));
  const [showErrors, setShowErrors] = useState(false);
  const ledger = isLedgerEntry(detail);
  const categoryType = detail.kind === "expense" ? "expense" : "income";
  const inlineCategory = useInlineCategory(categoryType, run);
  const errors = validateEditValues(values, detail);
  const visible = (field: keyof EditMovementFormValues): string | undefined =>
    showErrors ? errors[field] : undefined;
  const set = <Field extends keyof EditMovementFormValues>(
    field: Field,
    value: EditMovementFormValues[Field],
  ) => setValues((previous) => ({ ...previous, [field]: value }));

  async function submit(): Promise<void> {
    if (hasFormErrors(errors)) {
      setShowErrors(true);
      toast.error("Revisa los campos marcados.");
      return;
    }
    const categoryId = ledger
      ? await inlineCategory.resolve(values.categoryId, values.newCategoryName)
      : NONE_OPTION;
    if (categoryId === undefined) return;
    const body = toUpdateMovementBody(values, detail, categoryId);
    if (body === null) {
      toast.error(NOTHING_CHANGED);
      return;
    }
    const response = await run(
      () =>
        treasuryApiClient.treasury.movements[":id"].$patch({
          param: { id: detail.id },
          json: body,
        }),
      "Movimiento actualizado",
    );
    if (response) onDone();
  }

  return (
    <form
      className={movementEditFormMovementsPage.container}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <p className={movementEditFormMovementsPage.fixed}>
        El monto, la cuenta, la moneda y la fecha no se editan: anula el movimiento y regístralo de
        nuevo.
      </p>
      <BoardFormSection>
        <BoardInput
          error={visible("concept")}
          id="movement-edit-concept"
          label="Concepto"
          onChange={(event) => set("concept", event.target.value)}
          value={values.concept}
        />
        <BoardTextarea
          id="movement-edit-description"
          label="Descripción"
          onChange={(event) => set("description", event.target.value)}
          value={values.description}
        />
      </BoardFormSection>
      {ledger ? (
        <>
          <BoardFormDivider />
          <BoardFormSection>
            <CategoryField
              canCreate={can(access, PERMISSIONS.categories.create)}
              categories={[...lookups.categories, ...inlineCategory.created]}
              id="movement-edit-category"
              newName={values.newCategoryName}
              newNameError={visible("newCategoryName")}
              onNewNameChange={(name) => set("newCategoryName", name)}
              onValueChange={(categoryId) => set("categoryId", categoryId)}
              type={categoryType}
              value={values.categoryId}
            />
            <BoardSelect
              id="movement-edit-fund"
              label="Fondo"
              onValueChange={(fundId) => set("fundId", fundId)}
              options={fundOptions(lookups.funds)}
              value={values.fundId}
            />
            <BoardInput
              error={visible("counterpartyName")}
              id="movement-edit-counterparty"
              label={detail.kind === "expense" ? "A quién se pagó" : "De quién viene"}
              onChange={(event) => set("counterpartyName", event.target.value)}
              value={values.counterpartyName}
            />
            <BoardInput
              id="movement-edit-counterparty-tax-id"
              label="RUT o documento"
              onChange={(event) => set("counterpartyTaxId", event.target.value)}
              value={values.counterpartyTaxId}
            />
          </BoardFormSection>
          <BoardFormDivider />
          <BoardFormSection>
            <DocumentFields
              idPrefix="movement-edit"
              onChange={(changes) => setValues((previous) => ({ ...previous, ...changes }))}
              values={values}
            />
          </BoardFormSection>
        </>
      ) : null}
      <BoardFormDivider />
      <BoardTextarea
        error={visible("reason")}
        hint="Queda guardado con la versión anterior, a la vista de todos."
        id="movement-edit-reason"
        label="Motivo del cambio"
        onChange={(event) => set("reason", event.target.value)}
        value={values.reason}
      />
      <BoardFormFooter>
        <BoardButton disabled={busy} onClick={onDone} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton disabled={busy} type="submit" variant="primary">
          {busy ? "Guardando…" : "Guardar cambios"}
        </BoardButton>
      </BoardFormFooter>
    </form>
  );
}
