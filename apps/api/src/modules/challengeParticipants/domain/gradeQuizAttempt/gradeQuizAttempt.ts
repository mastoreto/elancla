import {
  fromStoredPoints,
  type QuizResultDto,
  type QuizServedQuestionDto,
  scoreQuizAttempt,
  toStoredPoints,
} from "@ancla/contracts";

/**
 * A question as frozen in an attempt: the only place the correct answer lives for a new attempt.
 * A `type`, not an interface: it is stored as JSON, which needs the implicit index signature.
 */
export type StoredQuizQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
};

export type QuizAnswers = readonly (number | null)[];

const isStoredQuestion = (value: unknown): value is StoredQuizQuestion => {
  if (typeof value !== "object" || value === null) return false;
  const question = value as Record<string, unknown>;
  return (
    typeof question.prompt === "string" &&
    Array.isArray(question.options) &&
    question.options.every((option) => typeof option === "string") &&
    Number.isInteger(question.correctIndex)
  );
};

/** The questions of a stored attempt; an unreadable column is treated as an attempt without any. */
export function parseStoredQuestions(value: unknown): StoredQuizQuestion[] {
  return Array.isArray(value) ? value.filter(isStoredQuestion) : [];
}

export function parseStoredAnswers(value: unknown): (number | null)[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) =>
    Number.isInteger(item) ? (item as number) : null,
  );
}

/** What a participant is served: the prompt and the options, never the answer. */
export function toServedQuestions(
  questions: readonly StoredQuizQuestion[],
): QuizServedQuestionDto[] {
  return questions.map(({ prompt, options }) => ({ prompt, options }));
}

/** How many answers match their question's `correctIndex`; a blank or missing answer never does. */
export function countCorrectAnswers(
  questions: readonly StoredQuizQuestion[],
  answers: QuizAnswers,
): number {
  return questions.filter(
    (question, index) => answers[index] === question.correctIndex,
  ).length;
}

/** The answers that cannot belong to this quiz: wrong length or an option that does not exist. */
export function findInvalidAnswer(
  questions: readonly StoredQuizQuestion[],
  answers: QuizAnswers,
): string | null {
  if (answers.length !== questions.length) {
    return `This quiz has ${questions.length} questions`;
  }
  const outOfRange = answers.findIndex(
    (answer, index) =>
      answer !== null && answer >= (questions[index]?.options.length ?? 0),
  );
  return outOfRange === -1
    ? null
    : `Question ${outOfRange + 1} has no such option`;
}

export interface GradedQuiz {
  correctCount: number;
  answeredCount: number;
  /** Doubled, as stored. */
  penaltyStored: number;
  pointsStored: number;
}

/** The server's grade of an attempt: hits, penalty for the leaves, and the points (never below 0). */
export function gradeQuizAttempt(input: {
  questions: readonly StoredQuizQuestion[];
  answers: QuizAnswers;
  leaves: number;
  level: number;
}): GradedQuiz {
  const correctCount = countCorrectAnswers(input.questions, input.answers);
  const answeredCount = input.answers.filter(
    (answer) => answer !== null,
  ).length;
  const score = scoreQuizAttempt({
    level: input.level,
    correctCount,
    answeredCount,
    leaves: input.leaves,
    submitted: true,
  });
  return {
    correctCount,
    answeredCount,
    penaltyStored: toStoredPoints(score.penalty),
    pointsStored: toStoredPoints(score.points),
  };
}

/** The result the participant sees once the quiz is graded, with the answers and explanations. */
export function toQuizResult(input: {
  questions: readonly StoredQuizQuestion[];
  answers: QuizAnswers;
  leaves: number;
  level: number;
}): QuizResultDto {
  const graded = gradeQuizAttempt(input);
  return {
    correctCount: graded.correctCount,
    total: input.questions.length,
    level: input.level,
    leaves: input.leaves,
    penaltyPoints: fromStoredPoints(graded.penaltyStored),
    points: fromStoredPoints(graded.pointsStored),
    questions: input.questions.map((question, index) => ({
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      ...(question.explanation ? { explanation: question.explanation } : {}),
      answer: input.answers[index] ?? null,
    })),
  };
}
