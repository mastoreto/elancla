import {
  DEVOTIONAL_QUIZ_MAX_QUESTIONS,
  DEVOTIONAL_QUIZ_MIN_OPTIONS,
  DEVOTIONAL_QUIZ_MIN_QUESTIONS,
  type DevotionalQuiz,
  devotionalQuiz,
} from "@ancla/contracts";
import type { QuizQuestionValues } from "../../types";

let nextQuestionKey = 0;

export function emptyQuizQuestion(): QuizQuestionValues {
  nextQuestionKey += 1;
  return {
    key: `question-${nextQuestionKey}`,
    prompt: "",
    options: Array.from({ length: DEVOTIONAL_QUIZ_MIN_OPTIONS }, () => ""),
    correctIndex: 0,
    explanation: "",
  };
}

/** The editor's questions from a stored quiz (none when the devotional has no quiz). */
export function toQuizValues(stored: DevotionalQuiz | undefined): QuizQuestionValues[] {
  return (stored ?? []).map((question) => ({
    ...emptyQuizQuestion(),
    prompt: question.prompt,
    options: [...question.options],
    correctIndex: question.correctIndex,
    explanation: question.explanation ?? "",
  }));
}

/** The quiz the API takes, trimmed; validated by `quizError` before it is sent. */
export function toQuizInput(questions: readonly QuizQuestionValues[]): DevotionalQuiz {
  return questions.map((question) => {
    const explanation = question.explanation.trim();
    return {
      prompt: question.prompt.trim(),
      options: question.options.map((option) => option.trim()),
      correctIndex: question.correctIndex,
      ...(explanation ? { explanation } : {}),
    };
  });
}

/** What to fix before saving, in Spanish; `undefined` when there is no quiz or it is complete. */
export function quizError(questions: readonly QuizQuestionValues[]): string | undefined {
  if (questions.length === 0) return undefined;
  if (
    questions.length < DEVOTIONAL_QUIZ_MIN_QUESTIONS ||
    questions.length > DEVOTIONAL_QUIZ_MAX_QUESTIONS
  ) {
    return `El cuestionario lleva entre ${DEVOTIONAL_QUIZ_MIN_QUESTIONS} y ${DEVOTIONAL_QUIZ_MAX_QUESTIONS} preguntas.`;
  }
  return devotionalQuiz.safeParse(toQuizInput(questions)).success
    ? undefined
    : "Completa cada pregunta, sus opciones y marca la respuesta correcta.";
}
