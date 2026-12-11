"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeChallengeFailure } from "../../../../lib/describeChallengeFailure";

interface UseDeleteDevotional {
  busy: boolean;
  remove: () => Promise<void>;
}

/** Deletes a devotional that never went live and goes back to the challenge. */
export function useDeleteDevotional(devotionalId: string): UseDeleteDevotional {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(): Promise<void> {
    setBusy(true);
    try {
      const response = await challengesApiClient.challenges.devotionals[":id"].$delete({
        param: { id: devotionalId },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Devocional eliminado");
      router.push(getChurchRoutePath("challenges", "content"));
      router.refresh();
    } catch {
      toast.error("No se pudo eliminar el devocional. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
