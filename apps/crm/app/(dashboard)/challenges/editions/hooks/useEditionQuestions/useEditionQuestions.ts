"use client";

import type { GenerateEditionQuestionsResponse, SkippedQuestionDayDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengeQuestionsApiClient } from "@/lib/api/challengeQuestionsApiClient";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo completar la acción. Revisa tu conexión.";

interface UseEditionQuestions {
  busy: boolean;
  /** The days the last generation left out, with the reason; `null` before the first one. */
  skipped: SkippedQuestionDayDto[] | null;
  /** Queues the bank of the whole edition as one batch. */
  generate: () => Promise<void>;
  /** Looks for finished batches and stores their questions ("Actualizar"). */
  refresh: () => Promise<void>;
}

function describeQueued({ requested, skipped }: GenerateEditionQuestionsResponse): string {
  if (requested === 0)
    return "No hay nada que pedir: todos los días tienen preguntas o están en camino.";
  const left = skipped.length > 0 ? ` Se salteó ${skipped.length} días: mira el detalle.` : "";
  return `${requested === 1 ? "Se envió 1 pedido" : `Se enviaron ${requested} pedidos`} (un nivel de un día cada uno). Llegan en hasta 24 horas.${left}`;
}

/** The network side of "Generar preguntas de la edición" and "Actualizar". */
export function useEditionQuestions(editionId: string): UseEditionQuestions {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [skipped, setSkipped] = useState<SkippedQuestionDayDto[] | null>(null);
  const edition = challengeQuestionsApiClient.challenges.editions[":id"].questions;
  const param = { id: editionId };

  async function run(
    request: () => Promise<Response>,
    onSuccess: (response: Response) => Promise<string>,
  ): Promise<void> {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      toast.success(await onSuccess(response));
      router.refresh();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    skipped,
    generate: () =>
      run(
        () => edition.generate.$post({ param }),
        async (response) => {
          const queued = (await response.json()) as GenerateEditionQuestionsResponse;
          setSkipped(queued.skipped);
          return describeQueued(queued);
        },
      ),
    refresh: () =>
      run(
        () => edition.collect.$post({ param }),
        async (response) => {
          const result = (await response.json()) as {
            created: number;
            waiting: number;
            errors: string[];
          };
          if (result.errors.length > 0) toast.error(result.errors.join(" "));
          if (result.created > 0)
            return `Llegaron ${result.created} preguntas nuevas para revisar.`;
          return result.waiting > 0
            ? "Los lotes todavía no terminaron. Vuelve a probar más tarde."
            : "No hay lotes esperando.";
        },
      ),
  };
}
