import {
  CHALLENGE_QUESTION_LEVELS,
  type ChallengeQuestionLevel,
} from "@ancla/contracts";
import { missingQuestionCount } from "../missingQuestionCount";

export interface LevelJob {
  level: ChallengeQuestionLevel;
  /** Questions to ask for. */
  count: number;
}

interface QuestionFacts {
  level: number;
  status: string;
}

/**
 * The levels of a day that need questions and how many: each wanted level (all by default) up to
 * the target, counting what is pending or approved. A full level gives no job.
 */
export function planLevelJobs(
  questions: readonly QuestionFacts[],
  wanted: readonly ChallengeQuestionLevel[] = CHALLENGE_QUESTION_LEVELS,
): LevelJob[] {
  const countOf = (level: number, status: string): number =>
    questions.filter((q) => q.level === level && q.status === status).length;
  return CHALLENGE_QUESTION_LEVELS.filter((level) => wanted.includes(level))
    .map((level) => ({
      level,
      count: missingQuestionCount(
        countOf(level, "PENDING"),
        countOf(level, "APPROVED"),
      ),
    }))
    .filter((job) => job.count > 0);
}
