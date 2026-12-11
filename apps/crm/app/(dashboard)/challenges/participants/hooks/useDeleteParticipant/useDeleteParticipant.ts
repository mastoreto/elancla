"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo eliminar al participante. Revisa tu conexión.";

interface UseDeleteParticipant {
  busy: boolean;
  remove: (participantId: string) => Promise<void>;
}

/** Erases a participant with their progress and devices (Ley 18.331), then reloads the list. */
export function useDeleteParticipant(): UseDeleteParticipant {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(participantId: string): Promise<void> {
    setBusy(true);
    try {
      const response = await challengesApiClient.challenges.participants[":id"].$delete({
        param: { id: participantId },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Participante eliminado.");
      router.refresh();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
