import { QUESTION_BANK_OPTIONS_MIN } from "@ancla/contracts";
import {
  normalizePrompt,
  parseQuestionRequestId,
  type QuestionRequest,
} from "../../domain";
import type { QuestionGenerator } from "../questionGenerator";

export const FAKE_QUESTION_MODEL = "fake-question-generator";

const FIRST_VERSE = /^(\d+:\d+)/;

interface FakeQuestionInput {
  level: number;
  count: number;
  /** A verse of the passage to cite, when the request carries its text. */
  verse: string | null;
  /** Normalized prompts already taken. */
  taken: ReadonlySet<string>;
  tag: string;
}

function fakeQuestions({ level, count, verse, taken, tag }: FakeQuestionInput) {
  const questions = [];
  for (let number = 1; questions.length < count; number += 1) {
    const prompt = `Pregunta ${number} de nivel ${level} (${tag})`;
    if (taken.has(normalizePrompt(prompt))) continue;
    const correctIndex = number % QUESTION_BANK_OPTIONS_MIN;
    questions.push({
      prompt,
      options: ["Opción A", "Opción B", "Opción C"],
      correctIndex,
      explanation: verse
        ? `La respuesta se apoya en el versículo ${verse} del pasaje.`
        : "La respuesta se apoya en el texto del día.",
    });
  }
  return questions;
}

const firstVerseOf = (request: QuestionRequest): string | null =>
  request.passageText.match(FIRST_VERSE)?.[1] ?? null;

/**
 * A generator with no network and no randomness for tests, CI and e2e (`QUESTION_GENERATOR=fake`).
 * The same input always gives the same questions; it never repeats a prompt the bank has. Batches
 * are stateless: they are "completed" at once and their answers are rebuilt from the request ids.
 */
export function createFakeQuestionGenerator(): QuestionGenerator {
  return {
    model: FAKE_QUESTION_MODEL,

    async generateLevel(request) {
      return fakeQuestions({
        level: request.level,
        count: request.count,
        verse: firstVerseOf(request),
        taken: new Set(request.existingPrompts.map(normalizePrompt)),
        tag: "prueba",
      });
    },

    async submitBatch() {
      return `fake_batch_${crypto.randomUUID()}`;
    },

    async pollBatch() {
      return { status: "completed" };
    },

    async collectBatch(providerBatchId, requests) {
      return requests.map(({ customId, count }) => {
        const parsed = parseQuestionRequestId(customId);
        if (!parsed) {
          return { customId, questions: null, error: "unknown request id" };
        }
        return {
          customId,
          questions: fakeQuestions({
            level: parsed.level,
            count,
            verse: null,
            taken: new Set(),
            tag: `lote ${providerBatchId.slice(-6)}`,
          }),
          error: null,
        };
      });
    },
  };
}
