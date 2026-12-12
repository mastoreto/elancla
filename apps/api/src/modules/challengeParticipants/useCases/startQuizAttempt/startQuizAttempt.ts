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
  QuizNotAvailableError,
  toLegacyQuizResult,
  toQuizAttemptDto,
} from "../../domain";
import { closeIfExpired } from "../finalizeQuizAttempt";
import { loadQuizDay } from "../loadQuizDay";

const MS_PER_SECOND = 1000;
/** The first level: every question has it until the adaptive levels arrive (plan 1.14, phase D). */
const FIRST_LEVEL = 1;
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
}): Promise<QuizAttemptDto> {
  const { day, defaultLocale } = await loadQuizDay(
    input.organizationId,
    input.day,
    input.now,
  );
  const existing = await findQuizAttempt(input.participantId, day.devotionalId);
  if (existing)
    return resume(await closeIfExpired(existing, input.now), input.now);

  const picked = pickAttemptQuestions(
    day.scored.translations,
    input.locale,
    defaultLocale,
  );
  if (!picked) throw new QuizNotAvailableError();
  const progress = await findProgressRow(input.participantId, day.devotionalId);
  const legacy = toLegacyQuizResult(picked.questions, progress?.quizAnswers);
  if (legacy) return { status: "submitted", result: legacy };

  const attempt = await createQuizAttempt({
    participantId: input.participantId,
    devotionalId: day.devotionalId,
    locale: picked.locale,
    level: FIRST_LEVEL,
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
): Promise<QuizAttemptDto> {
  if (attempt.submittedAt) return toQuizAttemptDto(attempt, now);
  const lastVisit = attempt.leaves.at(-1) ?? attempt.startedAt;
  if (now.getTime() - lastVisit.getTime() < RESUME_SAME_VISIT_MS) {
    return toQuizAttemptDto(attempt, now);
  }
  const leaves = addQuizLeave(attempt.leaves, now);
  if (!leaves) return toQuizAttemptDto(attempt, now);
  return toQuizAttemptDto(await replaceQuizLeaves(attempt.id, leaves), now);
}
