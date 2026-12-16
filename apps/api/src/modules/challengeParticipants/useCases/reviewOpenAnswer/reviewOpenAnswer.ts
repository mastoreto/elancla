import {
  AUDIT_ACTIONS,
  OPEN_ANSWER_POINTS_BY_VERDICT,
  type OpenAnswerDto,
  type ReviewOpenAnswerBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findOpenAnswerRow,
  listAttemptOpenAnswers,
  saveOpenAnswerReview,
  toOpenAnswerDto,
} from "../../../challengeOpenQuestions";
import { findQuizAttemptForRegrade, saveQuizAttemptRegrade } from "../../data";
import {
  gradeQuizAttempt,
  parseStoredAnswers,
  parseStoredQuestions,
} from "../../domain";

/**
 * The pastoral sets the grade of a written answer by hand (plan 1.16): the AI got it wrong, or it
 * could not answer at all. The answer's points follow the verdict (20, 10 or 0) and the attempt is
 * regraded from everything stored, so the participant's quiz points, the ranking and the progress
 * all move together. Audited with the grade before and after.
 */
export function reviewOpenAnswer(
  ctx: AuthenticatedContext,
  id: string,
  body: ReviewOpenAnswerBody,
  now: Date = new Date(),
): Promise<OpenAnswerDto> {
  return withTransaction(db, async (tx) => {
    const current = await findOpenAnswerRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The answer was not found");
    const attempt = await findQuizAttemptForRegrade(tx, current.attemptId);
    if (!attempt) throw new NotFoundError("The attempt was not found");

    const updated = await saveOpenAnswerReview(tx, id, {
      verdict: body.verdict,
      points: OPEN_ANSWER_POINTS_BY_VERDICT[body.verdict],
      reviewedAt: now,
    });
    const rows = await listAttemptOpenAnswers(attempt.id, tx);
    const graded = gradeQuizAttempt({
      questions: parseStoredQuestions(attempt.questions),
      answers: parseStoredAnswers(attempt.answers),
      leaves: attempt.leaves.length,
      level: attempt.level,
      open: rows.map((row) => ({
        index: row.position,
        text: row.text,
        verdict: row.verdict,
        points: row.points,
        feedback: row.feedback,
      })),
    });
    await saveQuizAttemptRegrade(tx, attempt.id, {
      correctCount: graded.correctCount,
      correctPoints: graded.correctPoints,
      penaltyPoints: graded.penaltyStored,
      points: graded.pointsStored,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeOpenQuestion.answerReviewed,
      entity: { type: "challengeOpenAnswer", id },
      before: { verdict: current.verdict, points: current.points },
      after: { verdict: updated.verdict, points: updated.points },
      metadata: { attemptId: attempt.id, quizPoints: graded.pointsStored },
    });
    return toOpenAnswerDto(updated, null);
  });
}
