"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo cambiar la edición activa. Revisa tu conexión.";

interface UseActivateEdition {
  busy: boolean;
  /** Makes `editionId` the edition the site shows, or none with `null`. */
  activate: (editionId: string | null) => Promise<void>;
}

/** The network side of "Activar" / "Desactivar" (D-61: one active edition at a time). */
export function useActivateEdition(): UseActivateEdition {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function activate(editionId: string | null): Promise<void> {
    setBusy(true);
    try {
      const response = await challengesApiClient.challenges["active-edition"].$put({
        json: { editionId },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success(
        editionId ? "Edición activada en el sitio" : "El sitio quedó sin edición activa",
      );
      router.refresh();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, activate };
}
