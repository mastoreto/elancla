"use client";

import { MAINTENANCE_PREVIEW_KEY_MIN_LENGTH } from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import { useSaveSiteSettings } from "../../../../hooks/useSaveSiteSettings";

const maintenancePreviewKeyWebsitePage = {
  container: cn(
    "mt-4 flex flex-col gap-3 rounded-[22px] bg-[var(--oro-50)] p-[18px]",
    "md:flex-row md:items-end",
  ),
  field: cn("flex-1"),
  actions: cn("flex gap-2"),
};

interface MaintenancePreviewKeyProps {
  hasKey: boolean;
  version: number;
}

/** The key that lets someone see the real site during maintenance, typed on the maintenance screen. */
export function MaintenancePreviewKey({ hasKey, version }: MaintenancePreviewKeyProps) {
  const [key, setKey] = useState("");
  const { canEdit, saving, save } = useSaveSiteSettings(version);
  const tooShort = key.length > 0 && key.length < MAINTENANCE_PREVIEW_KEY_MIN_LENGTH;

  async function saveKey(): Promise<void> {
    if (await save({ maintenancePreviewKey: key }, "Clave de vista previa guardada")) {
      setKey("");
    }
  }

  return (
    <div className={maintenancePreviewKeyWebsitePage.container}>
      <div className={maintenancePreviewKeyWebsitePage.field}>
        <BoardInput
          autoComplete="new-password"
          disabled={!canEdit || saving}
          error={tooShort ? `Al menos ${MAINTENANCE_PREVIEW_KEY_MIN_LENGTH} caracteres` : undefined}
          hint={
            hasKey
              ? "Hay una clave definida. Quien la escriba en la pantalla de mantenimiento ve el sitio real. Cambiarla o quitarla cierra el acceso a quienes ya entraron."
              : "Sin clave, nadie puede ver el sitio mientras está en mantenimiento."
          }
          id="site-maintenance-preview-key"
          label={hasKey ? "Nueva clave de vista previa" : "Clave de vista previa"}
          maxLength={100}
          onChange={(event) => setKey(event.target.value)}
          type="password"
          value={key}
        />
      </div>
      <div className={maintenancePreviewKeyWebsitePage.actions}>
        <BoardButton
          disabled={!canEdit || saving || key.length === 0 || tooShort}
          onClick={() => void saveKey()}
          variant="dark"
        >
          Guardar clave
        </BoardButton>
        {hasKey ? (
          <BoardButton
            disabled={!canEdit || saving}
            onClick={() =>
              void save({ maintenancePreviewKey: null }, "Clave de vista previa quitada")
            }
          >
            Quitar
          </BoardButton>
        ) : null}
      </div>
    </div>
  );
}
