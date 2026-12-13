import {
  CHALLENGE_QUESTION_LEVELS,
  type ChallengeQuestionDto,
  type ChallengeQuestionLevelDto,
  QUESTION_BANK_MIN_APPROVED_PER_LEVEL,
} from "@ancla/contracts";

/** The questions of a day grouped by level, with what the pastoral needs to see at a glance. */
export function summarizeQuestionBank(
  questions: readonly ChallengeQuestionDto[],
): ChallengeQuestionLevelDto[] {
  return CHALLENGE_QUESTION_LEVELS.map((level) => {
    const own = questions.filter((question) => question.level === level);
    const count = (status: ChallengeQuestionDto["status"]) =>
      own.filter((question) => question.status === status).length;
    const approved = count("APPROVED");
    return {
      level,
      approved,
      pending: count("PENDING"),
      discarded: count("DISCARDED"),
      belowMinimum: approved < QUESTION_BANK_MIN_APPROVED_PER_LEVEL,
      questions: own,
    };
  });
}
