import {
  OPEN_QUESTION_LEVEL,
  QUIZ_QUESTIONS_PER_ATTEMPT,
} from "@ancla/contracts";
import {
  findOpenQuestionsEnabled,
  listApprovedOpenQuestionRows,
  pickOpenQuestion,
} from "../../../challengeOpenQuestions";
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
  placeOpenQuestion,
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
 * The open question that takes the hardest place of the quiz (plan 1.16): only for the hardest
 * level, only for a client that can show it, only while the pastoral has the switch on, and only
 * when the day has an approved one. `null` otherwise, and the quiz stays multiple choice.
 */
async function dealOpenQuestion(input: {
  organizationId: string;
  devotionalId: string;
  level: number;
  locales: readonly string[];
  supportsOpenQuestions: boolean;
}): Promise<StoredQuizQuestion | null> {
  if (!input.supportsOpenQuestions || input.level !== OPEN_QUESTION_LEVEL) {
    return null;
  }
  if (!(await findOpenQuestionsEnabled(input.organizationId))) return null;
  const picked = pickOpenQuestion(
    await listApprovedOpenQuestionRows(input.devotionalId, input.locales),
  );
  if (!picked) return null;
  return {
    kind: "open",
    id: picked.id,
    level: OPEN_QUESTION_LEVEL,
    prompt: picked.prompt,
    options: [],
    correctIndex: -1,
    reference: picked.reference,
  };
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
  supportsOpenQuestions?: boolean;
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
    const questions: StoredQuizQuestion[] = picked.map((question) => ({
      id: question.id,
      level: question.level,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      ...(question.explanation ? { explanation: question.explanation } : {}),
    }));
    const open = await dealOpenQuestion({
      organizationId: input.organizationId,
      devotionalId: day.devotionalId,
      level,
      locales: [...new Set([chosen.locale, input.defaultLocale, input.locale])],
      supportsOpenQuestions: input.supportsOpenQuestions ?? false,
    });
    return {
      locale: chosen.locale,
      level,
      questions: open
        ? placeOpenQuestion(questions, open, QUIZ_QUESTIONS_PER_ATTEMPT)
        : questions,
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
