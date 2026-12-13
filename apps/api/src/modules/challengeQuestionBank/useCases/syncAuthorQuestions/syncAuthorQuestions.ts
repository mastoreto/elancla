import type { ChallengeDevotionalTranslation } from "@ancla/contracts";
import { db } from "@ancla/db";
import {
  createAuthorQuestionRows,
  listAuthorLocales,
  type NewAuthorQuestion,
} from "../../data";

/**
 * The quiz the author wrote, in the languages that have one. A language with no author question
 * in the bank yet is one whose quiz was published after the migration that copied the quizzes.
 */
function authorQuizOf(
  translations: Readonly<Record<string, ChallengeDevotionalTranslation>>,
): Map<string, NewAuthorQuestion[]> {
  const byLocale = new Map<string, NewAuthorQuestion[]>();
  for (const [locale, translation] of Object.entries(translations)) {
    const quiz = translation.quiz ?? [];
    if (quiz.length === 0) continue;
    byLocale.set(
      locale,
      quiz.map((question) => ({ ...question, locale })),
    );
  }
  return byLocale;
}

/**
 * Makes sure the author's quiz of a published day is in the bank (approved, level 1), so the day
 * can be assigned from the bank alone. Idempotent and safe under concurrent calls: a language that
 * already has author questions is left as it is (the pastoral may have edited or discarded
 * them), so it only fills the gap of a quiz published after the data migration. A quiz edited
 * after it was copied is not copied again: from then on the bank is the pastoral's to manage.
 */
export async function syncAuthorQuestions(input: {
  organizationId: string;
  devotionalId: string;
  translations: Readonly<Record<string, ChallengeDevotionalTranslation>>;
}): Promise<void> {
  const quizzes = authorQuizOf(input.translations);
  if (quizzes.size === 0) return;
  const missing = async (client: Parameters<typeof listAuthorLocales>[0]) => {
    const known = await listAuthorLocales(client, input.devotionalId);
    return [...quizzes.entries()].filter(([locale]) => !known.has(locale));
  };
  // The common case, every start after the first: nothing to add, no transaction.
  if ((await missing(db)).length === 0) return;
  await db.$transaction(async (tx) => {
    // Two first starts of a day at once would both copy the quiz: one waits for the other.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`author-questions:${input.devotionalId}`}))`;
    for (const [, questions] of await missing(tx)) {
      await createAuthorQuestionRows(
        tx,
        input.organizationId,
        input.devotionalId,
        questions,
      );
    }
  });
}
