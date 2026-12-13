import {
  type ChallengeQuestionDto,
  challengeQuestionContent,
  type UpdateChallengeQuestionBody,
} from "@ancla/contracts";
import type { QuizQuestionValues } from "../../types";

/** The editor's fields from a stored question. */
export function toQuestionValues(question: ChallengeQuestionDto): QuizQuestionValues {
  return {
    key: question.id,
    prompt: question.prompt,
    options: [...question.options],
    correctIndex: question.correctIndex,
    explanation: question.explanation ?? "",
  };
}

/** What the API takes, trimmed; `questionFormError` says whether it will be accepted. */
export function toQuestionBody(values: QuizQuestionValues): UpdateChallengeQuestionBody {
  return {
    prompt: values.prompt.trim(),
    options: values.options.map((option) => option.trim()),
    correctIndex: values.correctIndex,
    explanation: values.explanation.trim(),
  };
}

/** What to fix before saving, in Spanish; `undefined` when the question is complete. */
export function questionFormError(values: QuizQuestionValues): string | undefined {
  return challengeQuestionContent.safeParse(toQuestionBody(values)).success
    ? undefined
    : "Completa la pregunta, de 3 a 4 opciones distintas, marca la correcta y escribe la explicación con el versículo.";
}
