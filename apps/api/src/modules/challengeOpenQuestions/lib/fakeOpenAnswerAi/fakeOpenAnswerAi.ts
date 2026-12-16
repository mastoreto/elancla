import type { OpenVerdict } from "@ancla/contracts";
import type { OpenGrade } from "../../domain";
import type { OpenAnswerAi } from "../openAnswerAi";

export const FAKE_OPEN_ANSWER_MODEL = "fake-open-answer-ai";

/** An answer containing this marker makes the fake fail, to test the pending-review path. */
export const FAKE_GRADER_FAILURE_MARKER = "[grader-down]";

const MIN_SHARED_WORD_LENGTH = 5;
const ALIGNED_SHARE = 0.5;
const PARTIAL_SHARE = 0.2;

const FEEDBACK: Record<string, Record<OpenVerdict, string>> = {
  es: {
    ALIGNED: "¡Muy bien! Tu respuesta va en la línea del pasaje.",
    PARTIAL:
      "Vas por buen camino: vuelve a leer el pasaje y suma lo que falta.",
    OFF: "Todavía no va en la línea del pasaje: léelo de nuevo con calma.",
  },
  en: {
    ALIGNED: "Well done! Your answer follows the passage.",
    PARTIAL:
      "You are on the right track: read the passage again and add what is missing.",
    OFF: "It does not follow the passage yet: read it again slowly.",
  },
  pt: {
    ALIGNED: "Muito bem! Sua resposta segue a linha do texto.",
    PARTIAL:
      "Você está no caminho certo: leia o texto de novo e some o que falta.",
    OFF: "Ainda não segue a linha do texto: leia-o de novo com calma.",
  },
};

const wordsOf = (text: string): Set<string> =>
  new Set(
    (text.toLowerCase().match(/\p{L}+/gu) ?? []).filter(
      (word) => word.length >= MIN_SHARED_WORD_LENGTH,
    ),
  );

/** The share of the reference's long words the answer also uses. */
function sharedShare(reference: string, answer: string): number {
  const wanted = wordsOf(reference);
  if (wanted.size === 0) return 0;
  const given = wordsOf(answer);
  const shared = [...wanted].filter((word) => given.has(word)).length;
  return shared / wanted.size;
}

/**
 * A grader with no network and no randomness for tests, CI and e2e (`QUESTION_GENERATOR=fake`):
 * the verdict depends on how many of the reference's long words the answer uses.
 */
export function createFakeOpenAnswerAi(): OpenAnswerAi {
  return {
    model: FAKE_OPEN_ANSWER_MODEL,

    async grade(request): Promise<OpenGrade> {
      if (request.answer.includes(FAKE_GRADER_FAILURE_MARKER)) {
        throw new Error("the fake grader is down");
      }
      const share = sharedShare(request.reference, request.answer);
      const verdict: OpenVerdict =
        share >= ALIGNED_SHARE
          ? "ALIGNED"
          : share >= PARTIAL_SHARE
            ? "PARTIAL"
            : "OFF";
      const messages = FEEDBACK[request.locale] ?? FEEDBACK.es;
      return {
        verdict,
        feedback: (messages as Record<OpenVerdict, string>)[verdict],
      };
    },

    async propose(request) {
      const verse = request.passageText.match(/^(\d+:\d+)/)?.[1] ?? "1:1";
      const taken = new Set(request.existingPrompts);
      const proposals = [];
      for (let number = 1; proposals.length < request.count; number += 1) {
        const prompt = `Pregunta abierta ${number}: ¿qué dice ${request.passageReference} y cómo lo vives?`;
        if (taken.has(prompt)) continue;
        proposals.push({
          prompt,
          reference: `El pasaje enseña la gracia de Dios en Cristo (${verse}); se vive agradeciendo y compartiéndola.`,
        });
      }
      return proposals;
    },
  };
}
