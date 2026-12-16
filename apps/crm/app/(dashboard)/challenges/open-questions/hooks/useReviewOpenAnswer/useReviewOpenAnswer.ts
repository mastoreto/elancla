"use client";

import type { OpenVerdict } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengeOpenQuestionsApiClient } from "@/lib/api/challengeOpenQuestionsApiClient";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

interface UseReviewOpenAnswer {
  busy: boolean;
  review: (answerId: string, verdict: OpenVerdict) => Promise<void>;
}

/** Sets the grade of a written answer by hand; the participant's points follow. */
export function useReviewOpenAnswer(): UseReviewOpenAnswer {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function review(answerId: string, verdict: OpenVerdict): Promise<void> {
    setBusy(true);
    try {
      const response = await challengeOpenQuestionsApiClient.challenges["open-answers"][
        ":id"
      ].review.$put({ param: { id: answerId }, json: { verdict } });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success("Nota guardada: los puntos de la persona ya cambiaron.");
      router.refresh();
    } catch {
      toast.error("No se pudo guardar la nota. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, review };
}
