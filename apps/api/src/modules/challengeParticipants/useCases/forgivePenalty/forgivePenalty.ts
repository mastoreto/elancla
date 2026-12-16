import {
  AUDIT_ACTIONS,
  scoreQuizAttempt,
  toStoredPoints,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { type AuditSource, writeAudit } from "../../../../core/audit";
import { NotFoundError } from "../../../../core/errors";
import { findAttemptInChurches, markAttemptForgiven } from "../../data";
import { parseStoredAnswers } from "../../domain";
import { resolveAdminScope } from "../resolveAdminScope";

/**
 * Forgives the leaves of a quiz: from then on they cost nothing, in the ranking and in the
 * result. The stored points are recomputed with no leaves. Idempotent.
 */
export async function forgivePenalty(input: {
  organizationId: string;
  participantId: string;
  attemptId: string;
  source: AuditSource;
  now: Date;
}): Promise<void> {
  const scope = await resolveAdminScope(input);
  const attempt = await findAttemptInChurches(
    input.organizationId,
    input.attemptId,
    scope.churchIds,
  );
  if (!attempt) throw new NotFoundError("That quiz attempt was not found");
  if (attempt.forgivenAt) return;
  const answeredCount = parseStoredAnswers(attempt.answers).filter(
    (answer) => answer !== null,
  ).length;
  const score = scoreQuizAttempt({
    level: attempt.level,
    correctCount: attempt.correctCount,
    correctPoints: attempt.correctPoints,
    answeredCount,
    leaves: 0,
    submitted: true,
  });
  await markAttemptForgiven(attempt.id, {
    forgivenAt: input.now,
    forgivenBy: input.participantId,
    penaltyPoints: 0,
    points: toStoredPoints(score.points),
  });
  await writeAudit(db, input.source, {
    action: AUDIT_ACTIONS.challengeChurch.penaltyForgiven,
    entity: { type: "challengeQuizAttempt", id: attempt.id },
    metadata: { by: input.participantId },
  });
}
