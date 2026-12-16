"use client";

import {
  TREASURY_CATEGORY_CODE_MAX_LENGTH,
  TREASURY_NAME_MAX_LENGTH,
  type TreasuryCategoryDto,
  type TreasuryCategoryTypeValue,
} from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  BoardFormFooter,
  BoardFormSection,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { cn } from "@/lib/utils";
import { useTreasuryRequest } from "../../../../hooks/useTreasuryRequest";

const treasuryCategoryFormSettingsPage = {
  container: cn("flex flex-col gap-3.5"),
};

interface TreasuryCategoryFormProps {
  /** The list the category belongs to; fixed once it exists. */
  type: TreasuryCategoryTypeValue;
  /** `null` creates a new category at the end of its list. */
  category: TreasuryCategoryDto | null;
  onDone: () => void;
}

/** Create or rename one category (rubro) and set its optional code. */
export function TreasuryCategoryForm({ type, category, onDone }: TreasuryCategoryFormProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [code, setCode] = useState(category?.code ?? "");
  const [showErrors, setShowErrors] = useState(false);
  const { busy, run } = useTreasuryRequest();
  const nameError = name.trim() ? undefined : "Escribe un nombre.";

  async function submit(): Promise<void> {
    if (nameError) {
      setShowErrors(true);
      return;
    }
    const fields = { name: name.trim(), code: code.trim() || null };
    const response = await run(
      () =>
        category
          ? treasuryApiClient.treasury.categories[":id"].$patch({
              param: { id: category.id },
              json: { ...fields, version: category.version },
            })
          : treasuryApiClient.treasury.categories.$post({ json: { type, ...fields } }),
      category ? "Rubro actualizado" : "Rubro creado",
    );
    if (response) onDone();
  }

  return (
    <form
      className={treasuryCategoryFormSettingsPage.container}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <BoardFormSection>
        <BoardInput
          error={showErrors ? nameError : undefined}
          id="treasury-category-name"
          label="Nombre"
          maxLength={TREASURY_NAME_MAX_LENGTH}
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        <BoardInput
          hint="Opcional. Sirve para ordenar o cruzar con la contabilidad externa."
          id="treasury-category-code"
          label="Código"
          maxLength={TREASURY_CATEGORY_CODE_MAX_LENGTH}
          onChange={(event) => setCode(event.target.value)}
          value={code}
        />
      </BoardFormSection>
      <BoardFormFooter>
        <BoardButton disabled={busy} onClick={onDone} variant="ghost">
          Cancelar
        </BoardButton>
        <BoardButton disabled={busy} type="submit" variant="primary">
          {busy ? "Guardando…" : "Guardar"}
        </BoardButton>
      </BoardFormFooter>
    </form>
  );
}
