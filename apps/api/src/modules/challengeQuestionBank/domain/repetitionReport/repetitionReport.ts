import {
  CHALLENGE_QUESTION_LEVELS,
  type ChallengeQuestionLevel,
  QUESTION_REPETITION_MAX_RATE,
  type QuestionRepetitionLevelDto,
} from "@ancla/contracts";
import type { RepetitionRate } from "../repetitionRate";

const isQuestionLevel = (level: number): level is ChallengeQuestionLevel =>
  (CHALLENGE_QUESTION_LEVELS as readonly number[]).includes(level);

/** The measured repetition of a day as the CRM shows it: with the verdict against the 30% target. */
export function repetitionReport(
  levels: readonly RepetitionRate[],
): QuestionRepetitionLevelDto[] {
  return levels.flatMap(({ level, attempts, rate }) =>
    isQuestionLevel(level)
      ? [
          {
            level,
            attempts,
            rate,
            aboveTarget: rate !== null && rate > QUESTION_REPETITION_MAX_RATE,
          },
        ]
      : [],
  );
}
