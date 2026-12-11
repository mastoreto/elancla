"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

interface UseDeleteEdition {
  busy: boolean;
  /** `goToList` leaves the page (the edit page); the list refreshes in place. */
  remove: (id: string, options?: { goToList?: boolean }) => Promise<void>;
}

/** Deletes an edition without content; from the editor it goes back to the editions list. */
export function useDeleteEdition(): UseDeleteEdition {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(id: string, options: { goToList?: boolean } = {}): Promise<void> {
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
      if (options.goToList) router.push(getChurchRoutePath("challenges", "editions"));
      router.refresh();
    } catch {
      toast.error("No se pudo eliminar la edición. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
