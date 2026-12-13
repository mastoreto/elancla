import { QUIZ_QUESTIONS_PER_ATTEMPT } from "@ancla/contracts";
import {
  listApprovedQuestionRows,
  syncAuthorQuestions,
} from "../../../challengeQuestionBank";
import { listGradedAttemptsForLevel } from "../../data";
import {
  ADAPTIVE_WINDOW,
  type AssignableQuestion,
  assignQuestions,
  FIRST_LEVEL,
  type GradedAttemptHistory,
  levelFromHistory,
  parseStoredAnswers,
  parseStoredQuestions,
  pickAttemptQuestions,
  type StoredQuizQuestion,
} from "../../domain";
import type { EditionDay } from "../loadEditionDays";

/** The quiz a participant is about to start. */
export interface AssignedQuiz {
  locale: string;
  /** The adaptive level of the participant (what the attempt is stored with). */
  level: number;
  questions: StoredQuizQuestion[];
}

/**
 * Attempts to read for the level: each has the questions of one quiz, so this always covers the
 * latest `ADAPTIVE_WINDOW` answers, even with one-question quizzes.
 */
const HISTORY_ATTEMPTS = ADAPTIVE_WINDOW;

const toAssignable = (
  row: Awaited<ReturnType<typeof listApprovedQuestionRows>>[number],
): AssignableQuestion => ({
  id: row.id,
  level: row.level,
  prompt: row.prompt,
  options: row.options,
  correctIndex: row.correctIndex,
  explanation: row.explanation,
  timesServed: row.timesServed,
});

/**
 * The language to serve a day in: the participant's, else the church's, taking the first that can
 * fill a quiz by itself; when neither can, the one with most approved questions.
 */
async function pickBank(
  devotionalId: string,
  locales: readonly string[],
): Promise<{ locale: string; bank: AssignableQuestion[] } | null> {
  let best: { locale: string; bank: AssignableQuestion[] } | null = null;
  for (const locale of locales) {
    const bank = (await listApprovedQuestionRows(devotionalId, locale)).map(
      toAssignable,
    );
    if (bank.length >= QUIZ_QUESTIONS_PER_ATTEMPT) return { locale, bank };
    if (bank.length > (best?.bank.length ?? 0)) best = { locale, bank };
  }
  return best;
}

async function loadParticipantLevel(
  participantId: string,
  editionId: string,
): Promise<number> {
  const rows = await listGradedAttemptsForLevel(
    participantId,
    editionId,
    HISTORY_ATTEMPTS,
  );
  const history: GradedAttemptHistory[] = rows.map((row) => ({
    level: row.level,
    questions: parseStoredQuestions(row.questions),
    answers: parseStoredAnswers(row.answers),
  }));
  return levelFromHistory(history);
}

/**
 * Picks the quiz of a participant for a day (plan 1.14, phase D): their adaptive level, then the
 * approved questions of the day's bank that were served the least. The author's quiz is made sure
 * to be in the bank first (it is approved at level 1), so a day with only that quiz works the
 * same way. If the bank has nothing approved (the pastoral discarded it all), the quiz the author
 * wrote is served as it is. `null` when the day has no questions at all.
 */
export async function assignAttemptQuestions(input: {
  organizationId: string;
  participantId: string;
  editionId: string;
  day: EditionDay;
  locale: string;
  defaultLocale: string;
}): Promise<AssignedQuiz | null> {
  const { day } = input;
  await syncAuthorQuestions({
    organizationId: input.organizationId,
    devotionalId: day.devotionalId,
    translations: day.scored.translations,
  });
  const level = await loadParticipantLevel(
    input.participantId,
    input.editionId,
  );
  const chosen = await pickBank(day.devotionalId, [
    ...new Set([input.locale, input.defaultLocale]),
  ]);
  if (chosen) {
    const picked = assignQuestions({
      candidates: chosen.bank,
      level,
    });
    return {
      locale: chosen.locale,
      level,
      questions: picked.map((question) => ({
        id: question.id,
        level: question.level,
        prompt: question.prompt,
        options: question.options,
        correctIndex: question.correctIndex,
        ...(question.explanation ? { explanation: question.explanation } : {}),
      })),
    };
  }
  const authored = pickAttemptQuestions(
    day.scored.translations,
    input.locale,
    input.defaultLocale,
  );
  if (!authored) return null;
  return {
    locale: authored.locale,
    level,
    questions: authored.questions.map((question) => ({
      ...question,
      level: FIRST_LEVEL,
    })),
  };
}
