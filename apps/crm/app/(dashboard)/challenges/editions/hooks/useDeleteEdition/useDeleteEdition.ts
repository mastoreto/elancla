"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

interface UseDeleteEdition {
  busy: boolean;
  remove: (id: string) => Promise<void>;
}

/** Deletes an edition without devotionals and goes back to the list. */
export function useDeleteEdition(): UseDeleteEdition {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(id: string): Promise<void> {
    setBusy(true);
    try {
      const response = await challengesApiClient.challenges.editions[":id"].$delete({
        param: { id },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Edición eliminada");
      router.push(getChurchRoutePath("challenges"));
      router.refresh();
    } catch {
      toast.error("No se pudo eliminar la edición. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
