"use client";

import type { ChallengeQuestionStatus, OpenQuestionContent } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengeOpenQuestionsApiClient } from "@/lib/api/challengeOpenQuestionsApiClient";
import { describeChallengeFailure } from "../../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo completar la acción. Revisa tu conexión.";
const PROPOSALS_PER_CALL = 2;

interface UseOpenQuestions {
  busy: boolean;
  /** Writes a question of the pastoral's own; it is approved at once. Resolves to whether it worked. */
  create: (body: OpenQuestionContent) => Promise<boolean>;
  save: (questionId: string, body: OpenQuestionContent) => Promise<boolean>;
  setStatus: (questionId: string, status: ChallengeQuestionStatus) => Promise<void>;
  /** Asks the AI to propose questions with their reference answers; they wait for approval. */
  propose: () => Promise<void>;
}

/** The network side of the open questions of a day: every action toasts and refreshes the page. */
export function useOpenQuestions(devotionalId: string): UseOpenQuestions {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(
    request: () => Promise<Response>,
    onSuccess: (response: Response) => Promise<string | undefined>,
  ): Promise<boolean> {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return false;
      }
      const message = await onSuccess(response);
      if (message) toast.success(message);
      router.refresh();
      return true;
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const api = challengeOpenQuestionsApiClient.challenges;
  const day = api.devotionals[":id"]["open-questions"];
  const param = { id: devotionalId };

  return {
    busy,
    create: (body) =>
      run(
        () => day.$post({ param, json: body }),
        async () => "Pregunta guardada",
      ),
    save: (questionId, body) =>
      run(
        () => api["open-questions"][":id"].$put({ param: { id: questionId }, json: body }),
        async () => "Pregunta guardada",
      ),
    setStatus: async (questionId, status) => {
      await run(
        () =>
          api["open-questions"][":id"].status.$put({ param: { id: questionId }, json: { status } }),
        async () => undefined,
      );
    },
    propose: async () => {
      await run(
        () => day.propose.$post({ param, json: { count: PROPOSALS_PER_CALL } }),
        async (response) => {
          const { created } = (await response.json()) as { created: number };
          return created === 0
            ? "La IA no propuso preguntas nuevas: prueba de nuevo."
            : `${created} preguntas propuestas, por revisar.`;
        },
      );
    },
  };
}
