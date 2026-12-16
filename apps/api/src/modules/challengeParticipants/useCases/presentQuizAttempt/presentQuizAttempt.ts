import type { QuizAttemptDto } from "@ancla/contracts";
import { listAttemptOpenAnswers } from "../../../challengeOpenQuestions";
import type { QuizAttemptRow } from "../../data";
import {
  type OpenOutcome,
  parseStoredQuestions,
  type QuizAttemptExtras,
  toQuizAttemptDto,
} from "../../domain";

/** How the written answers of a stored attempt were graded; nothing to read without open questions. */
export async function loadOpenOutcomes(
  attempt: Pick<QuizAttemptRow, "id" | "questions">,
): Promise<OpenOutcome[]> {
  const hasOpen = parseStoredQuestions(attempt.questions).some(
    (question) => question.kind === "open",
  );
  if (!hasOpen) return [];
  const rows = await listAttemptOpenAnswers(attempt.id);
  return rows.map((row) => ({
    index: row.position,
    text: row.text,
    verdict: row.verdict,
    points: row.points,
    feedback: row.feedback,
  }));
}

/**
 * What the participant sees of a stored attempt. A graded one carries how its written answers were
 * graded, read from where they are stored; the other units' extras ride along unchanged.
 */
export async function presentQuizAttempt(
  attempt: QuizAttemptRow,
  now: Date,
  extras: QuizAttemptExtras = {},
): Promise<QuizAttemptDto> {
  const openOutcomes = attempt.submittedAt
    ? await loadOpenOutcomes(attempt)
    : [];
  return toQuizAttemptDto(attempt, now, { ...extras, openOutcomes });
}
