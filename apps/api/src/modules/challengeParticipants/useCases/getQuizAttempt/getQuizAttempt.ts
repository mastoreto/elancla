import type { QuizAttemptDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { getApiEnv } from "../../../../core/env";
import {
  findChurchOfParticipant,
  findProgressRow,
  findQuizAttempt,
} from "../../data";
import {
  pickAttemptQuestions,
  resolveFairPlayNotice,
  toLegacyQuizResult,
} from "../../domain";
import { closeIfExpired } from "../finalizeQuizAttempt";
import { loadQuizDay } from "../loadQuizDay";
import { presentQuizAttempt } from "../presentQuizAttempt";

/**
 * The quiz of a day as this participant stands in it, without starting anything: not started,
 * open, or submitted with its result. A day answered with the app up to 0.2.2 shows as submitted.
 */
export async function getQuizAttempt(input: {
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
  const [attempt, progress] = await Promise.all([
    findQuizAttempt(input.participantId, day.devotionalId),
    findProgressRow(input.participantId, day.devotionalId),
  ]);
  if (attempt) {
    return presentQuizAttempt(
      await closeIfExpired(attempt, input.now),
      input.now,
      { halved: progress?.recovery === "halved" },
    );
  }
  const picked = pickAttemptQuestions(
    day.scored.translations,
    input.locale,
    defaultLocale,
  );
  const legacy = picked
    ? toLegacyQuizResult(picked.questions, progress?.quizAnswers)
    : null;
  if (legacy) return { status: "submitted", result: legacy };
  // The notice of the participant's church; with churches off, the apps show the default one.
  if (!getApiEnv().CHALLENGE_CHURCHES_ENABLED) return { status: "not_started" };
  const church = await findChurchOfParticipant(db, input.participantId);
  return {
    status: "not_started",
    fairPlay: resolveFairPlayNotice(church, input.locale, defaultLocale),
  };
}
