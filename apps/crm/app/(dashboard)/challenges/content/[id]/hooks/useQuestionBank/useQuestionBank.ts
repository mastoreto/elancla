"use client";

import type {
  ChallengeQuestionLevel,
  ChallengeQuestionStatus,
  UpdateChallengeQuestionBody,
} from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengeQuestionsApiClient } from "@/lib/api/challengeQuestionsApiClient";
import { describeChallengeFailure } from "../../../../lib/describeChallengeFailure";
import { describeGeneration } from "../../utils/describeGeneration";

const FALLBACK_MESSAGE = "No se pudo completar la acción. Revisa tu conexión.";

interface UseQuestionBank {
  busy: boolean;
  /** Writes the questions each level is missing (all of them when `levels` is omitted). */
  generate: (levels?: ChallengeQuestionLevel[]) => Promise<void>;
  setStatus: (questionId: string, status: ChallengeQuestionStatus) => Promise<void>;
  approveLevel: (level: ChallengeQuestionLevel) => Promise<void>;
  /** Saves the edited text of a question; resolves to whether it worked. */
  save: (questionId: string, body: UpdateChallengeQuestionBody) => Promise<boolean>;
}

/** The network side of the "Preguntas" tab: every action toasts and refreshes the page data. */
export function useQuestionBank(devotionalId: string): UseQuestionBank {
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

  const questions = challengeQuestionsApiClient.challenges.questions;
  const days = challengeQuestionsApiClient.challenges.devotionals[":id"].questions;
  const param = { id: devotionalId };

  return {
    busy,
    generate: async (levels) => {
      await run(
        () => days.generate.$post({ param, json: levels ? { levels } : {} }),
        async (response) => {
          const { report } = (await response.json()) as {
            report: Parameters<typeof describeGeneration>[0];
          };
          return describeGeneration(report);
        },
      );
    },
    setStatus: async (questionId, status) => {
      await run(
        () => questions[":id"].status.$put({ param: { id: questionId }, json: { status } }),
        async () => undefined,
      );
    },
    approveLevel: async (level) => {
      await run(
        () => days["approve-level"].$post({ param, json: { level } }),
        async (response) => {
          const { approved } = (await response.json()) as { approved: number };
          return approved === 1 ? "1 pregunta aprobada" : `${approved} preguntas aprobadas`;
        },
      );
    },
    save: (questionId, body) =>
      run(
        () => questions[":id"].$put({ param: { id: questionId }, json: body }),
        async () => "Pregunta guardada",
      ),
  };
}
