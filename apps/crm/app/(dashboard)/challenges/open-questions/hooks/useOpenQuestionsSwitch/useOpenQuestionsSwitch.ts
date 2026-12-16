"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengeOpenQuestionsApiClient } from "@/lib/api/challengeOpenQuestionsApiClient";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

interface UseOpenQuestionsSwitch {
  busy: boolean;
  enabled: boolean;
  setEnabled: (enabled: boolean) => Promise<void>;
}

/** The switch that serves open questions to the participants: saves and tells what changed. */
export function useOpenQuestionsSwitch(initial: boolean): UseOpenQuestionsSwitch {
  const router = useRouter();
  const [enabled, setCurrent] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function setEnabled(next: boolean): Promise<void> {
    setBusy(true);
    try {
      const response = await challengeOpenQuestionsApiClient.challenges[
        "open-questions"
      ].settings.$put({ json: { enabled: next } });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      setCurrent(next);
      toast.success(
        next
          ? "Preguntas abiertas activadas: las verá quien esté en el nivel 3 con la app o el sitio al día."
          : "Preguntas abiertas apagadas: los próximos cuestionarios serán de opción múltiple.",
      );
      router.refresh();
    } catch {
      toast.error("No se pudo guardar. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, enabled, setEnabled };
}
