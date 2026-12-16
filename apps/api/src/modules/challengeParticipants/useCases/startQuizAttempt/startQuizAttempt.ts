import { QUIZ_TIME_LIMIT_SECONDS, type QuizAttemptDto } from "@ancla/contracts";
import {
  createQuizAttempt,
  findProgressRow,
  findQuizAttempt,
  replaceQuizLeaves,
} from "../../data";
import {
  addQuizLeave,
  pickAttemptQuestions,
  type QuizAttemptExtras,
  QuizNotAvailableError,
  toLegacyQuizResult,
  toQuizAttemptDto,
} from "../../domain";
import { assignAttemptQuestions } from "../assignAttemptQuestions";
import { closeIfExpired } from "../finalizeQuizAttempt";
import { loadQuizDay } from "../loadQuizDay";
import { presentQuizAttempt } from "../presentQuizAttempt";

const MS_PER_SECOND = 1000;
/**
 * Asking for an open quiz again right after it started or after the last leave (a double tap, a
 * retry) is the same visit; later, the participant had left the screen and came back.
 */
const RESUME_SAME_VISIT_MS = 3000;

/**
 * Starts the quiz of a day, or picks up the open one. One attempt per day: once it is submitted
 * (or its time ran out) the same call returns the result. Coming back to an open attempt after
 * the app or the page was closed counts as a leave, since nothing could be watched meanwhile.
 */
export async function startQuizAttempt(input: {
  organizationId: string;
  participantId: string;
  locale: string;
  day: number;
  now: Date;
  /** The client can show an open question (plan 1.16); an older one is never given one. */
  supportsOpenQuestions?: boolean;
}): Promise<QuizAttemptDto> {
  const { day, defaultLocale, editionId } = await loadQuizDay(
    input.organizationId,
    input.day,
    input.now,
  );
  const existing = await findQuizAttempt(input.participantId, day.devotionalId);
  if (existing) {
    const progress = await findProgressRow(
      input.participantId,
      day.devotionalId,
    );
    return resume(await closeIfExpired(existing, input.now), input.now, {
      halved: progress?.recovery === "halved",
    });
  }

  // A day answered with the app up to 0.2.2 (graded on the device) cannot be played again.
  const authored = pickAttemptQuestions(
    day.scored.translations,
    input.locale,
    defaultLocale,
  );
  if (authored) {
    const progress = await findProgressRow(
      input.participantId,
      day.devotionalId,
    );
    const legacy = toLegacyQuizResult(
      authored.questions,
      progress?.quizAnswers,
    );
    if (legacy) return { status: "submitted", result: legacy };
  }
  const picked = await assignAttemptQuestions({
    organizationId: input.organizationId,
    participantId: input.participantId,
    editionId,
    day,
    locale: input.locale,
    defaultLocale,
    supportsOpenQuestions: input.supportsOpenQuestions ?? false,
  });
  if (!picked) throw new QuizNotAvailableError();

  const attempt = await createQuizAttempt({
    participantId: input.participantId,
    devotionalId: day.devotionalId,
    locale: picked.locale,
    level: picked.level,
    questionIds: picked.questions.flatMap((question) =>
      question.id && question.kind !== "open" ? [question.id] : [],
    ),
    openQuestionIds: picked.questions.flatMap((question) =>
      question.id && question.kind === "open" ? [question.id] : [],
    ),
    questions: picked.questions,
    startedAt: input.now,
    expiresAt: new Date(
      input.now.getTime() + QUIZ_TIME_LIMIT_SECONDS * MS_PER_SECOND,
    ),
  });
  return toQuizAttemptDto(attempt, input.now);
}

async function resume(
  attempt: Awaited<ReturnType<typeof closeIfExpired>>,
  now: Date,
  extras: QuizAttemptExtras,
): Promise<QuizAttemptDto> {
  if (attempt.submittedAt) return presentQuizAttempt(attempt, now, extras);
  const lastVisit = attempt.leaves.at(-1) ?? attempt.startedAt;
  if (now.getTime() - lastVisit.getTime() < RESUME_SAME_VISIT_MS) {
    return toQuizAttemptDto(attempt, now, extras);
  }
  const leaves = addQuizLeave(attempt.leaves, now);
  if (!leaves) return toQuizAttemptDto(attempt, now, extras);
  return toQuizAttemptDto(
    await replaceQuizLeaves(attempt.id, leaves),
    now,
    extras,
  );
}
