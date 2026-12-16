import {
  correctAnswerPoints,
  fromStoredPoints,
  OPEN_ANSWER_MAX_POINTS,
  OPEN_QUESTION_LEVEL,
  type OpenVerdict,
  type QuizOpenResultDto,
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
  /** The bank question it was taken from; absent for the author's quiz served as a fallback. */
  id?: string;
  /** Its own difficulty (1 to 3); absent: the attempt's level. */
  level?: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  /**
   * `open`: answered with written text (plan 1.16). It has no options and no correct index (-1);
   * `id` is the open question's and `reference` the pastoral answer, which never leaves the server.
   */
  kind?: "open";
  reference?: string;
};

/** How one written answer of an attempt was graded; `index` is the question's position. */
export interface OpenOutcome {
  index: number;
  text: string;
  /** `null`: the grader could not answer; the pastoral reviews it and it scores nothing meanwhile. */
  verdict: OpenVerdict | null;
  /** Real points: 20, 10 or 0. */
  points: number;
  feedback: string | null;
}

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

/** The level a question counts at: its own, else the attempt's. */
const levelOf = (question: StoredQuizQuestion, attemptLevel: number): number =>
  question.kind === "open"
    ? OPEN_QUESTION_LEVEL
    : (question.level ?? attemptLevel);

/** What a question is worth when answered right: the open ones by their own scale. */
const worthOf = (question: StoredQuizQuestion, attemptLevel: number): number =>
  question.kind === "open"
    ? OPEN_ANSWER_MAX_POINTS
    : correctAnswerPoints(levelOf(question, attemptLevel));

/** What a participant is served: the prompt, the options and what it is worth, never the answer. */
export function toServedQuestions(
  questions: readonly StoredQuizQuestion[],
  attemptLevel: number,
): QuizServedQuestionDto[] {
  return questions.map((question) => ({
    kind: question.kind === "open" ? "open" : "choice",
    prompt: question.prompt,
    options: question.options,
    level: levelOf(question, attemptLevel),
    points: worthOf(question, attemptLevel),
  }));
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

/** The bank questions answered correctly, for their hit counters (the fallback has no ids). */
export function correctQuestionIds(
  questions: readonly StoredQuizQuestion[],
  answers: QuizAnswers,
): string[] {
  return questions.flatMap((question, index) =>
    question.id !== undefined && answers[index] === question.correctIndex
      ? [question.id]
      : [],
  );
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

/**
 * The written answers that cannot belong to this quiz: text for a multiple-choice question, or more
 * entries than questions. Blank entries are fine anywhere.
 */
export function findInvalidOpenAnswer(
  questions: readonly StoredQuizQuestion[],
  openAnswers: readonly (string | null)[] | undefined,
): string | null {
  if (!openAnswers) return null;
  if (openAnswers.length > questions.length) {
    return `This quiz has ${questions.length} questions`;
  }
  const misplaced = openAnswers.findIndex(
    (text, index) =>
      (text ?? "").trim() !== "" && questions[index]?.kind !== "open",
  );
  return misplaced === -1
    ? null
    : `Question ${misplaced + 1} is not an open question`;
}

/** What the correct answers are worth together: each by the level of its own question. */
export function sumCorrectPoints(
  questions: readonly StoredQuizQuestion[],
  answers: QuizAnswers,
  attemptLevel: number,
): number {
  return questions.reduce(
    (sum, question, index) =>
      answers[index] === question.correctIndex
        ? sum + correctAnswerPoints(levelOf(question, attemptLevel))
        : sum,
    0,
  );
}

/** What the written answers add to a grade: points, the hits among them and the answers sent. */
function summarizeOpen(open: readonly OpenOutcome[]): {
  points: number;
  hits: number;
  answered: number;
} {
  return {
    points: open.reduce((sum, outcome) => sum + outcome.points, 0),
    hits: open.filter((outcome) => outcome.verdict === "ALIGNED").length,
    answered: open.filter((outcome) => outcome.text !== "").length,
  };
}

export interface GradedQuiz {
  correctCount: number;
  /** What the hits are worth together (5, 7 or 10 each by its question's level). */
  correctPoints: number;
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
  /** The written answers, graded; absent for a quiz without open questions. */
  open?: readonly OpenOutcome[];
}): GradedQuiz {
  const open = summarizeOpen(input.open ?? []);
  const correctCount =
    countCorrectAnswers(input.questions, input.answers) + open.hits;
  const answeredCount =
    input.answers.filter((answer) => answer !== null).length + open.answered;
  const correctPoints =
    sumCorrectPoints(input.questions, input.answers, input.level) + open.points;
  const score = scoreQuizAttempt({
    level: input.level,
    correctCount,
    correctPoints,
    answeredCount,
    leaves: input.leaves,
    submitted: true,
  });
  return {
    correctCount,
    correctPoints,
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
  open?: readonly OpenOutcome[];
}): QuizResultDto {
  const graded = gradeQuizAttempt(input);
  const outcomeAt = (index: number): OpenOutcome | undefined =>
    input.open?.find((outcome) => outcome.index === index);
  return {
    correctCount: graded.correctCount,
    total: input.questions.length,
    level: input.level,
    leaves: input.leaves,
    penaltyPoints: fromStoredPoints(graded.penaltyStored),
    points: fromStoredPoints(graded.pointsStored),
    questions: input.questions.map((question, index) => ({
      kind: question.kind === "open" ? "open" : "choice",
      prompt: question.prompt,
      options: question.options,
      level: levelOf(question, input.level),
      points: worthOf(question, input.level),
      correctIndex: question.correctIndex,
      ...(question.explanation ? { explanation: question.explanation } : {}),
      answer: input.answers[index] ?? null,
      ...(question.kind === "open"
        ? { open: toOpenResult(outcomeAt(index)) }
        : {}),
    })),
  };
}

/** The written answer as the participant sees it; a question left blank has nothing to show. */
function toOpenResult(outcome: OpenOutcome | undefined): QuizOpenResultDto {
  if (!outcome) return { text: "", verdict: "OFF", pointsEarned: 0 };
  return {
    text: outcome.text,
    verdict: outcome.verdict,
    pointsEarned: outcome.points,
    ...(outcome.feedback ? { feedback: outcome.feedback } : {}),
  };
}
