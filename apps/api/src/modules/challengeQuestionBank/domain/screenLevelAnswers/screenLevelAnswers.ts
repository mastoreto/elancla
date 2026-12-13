import type {
  ChallengeQuestionContent,
  ChallengeQuestionLevel,
} from "@ancla/contracts";
import type { PassageRange } from "../../../bible";
import type { LevelJob } from "../planLevelJobs";
import {
  type ScreeningReport,
  screenGeneratedQuestions,
} from "../screenGeneratedQuestions";

export interface LevelQuestion extends ChallengeQuestionContent {
  level: ChallengeQuestionLevel;
}

export interface ScreenedLevels {
  accepted: LevelQuestion[];
  report: ScreeningReport & { failedLevels: ChallengeQuestionLevel[] };
}

interface ScreenLevelsInput {
  jobs: readonly LevelJob[];
  /** What each job's generator call came to, in the same order. */
  answers: readonly PromiseSettledResult<unknown[]>[];
  range: PassageRange;
  /** Prompts the day already has; the accepted ones are added as levels are screened. */
  existingPrompts: readonly string[];
}

/**
 * Screens the answers of every level of a day in order, so a question repeated across levels is
 * dropped too. A level whose call failed is reported and the others are kept.
 */
export function screenLevelAnswers({
  jobs,
  answers,
  range,
  existingPrompts,
}: ScreenLevelsInput): ScreenedLevels {
  const taken = [...existingPrompts];
  const accepted: LevelQuestion[] = [];
  const report: ScreenedLevels["report"] = {
    duplicates: 0,
    outsidePassage: 0,
    invalid: 0,
    failedLevels: [],
  };
  jobs.forEach((job, index) => {
    const answer = answers[index];
    if (answer?.status !== "fulfilled") {
      report.failedLevels.push(job.level);
      return;
    }
    const screened = screenGeneratedQuestions({
      raw: answer.value,
      range,
      existingPrompts: taken,
      limit: job.count,
    });
    report.duplicates += screened.report.duplicates;
    report.outsidePassage += screened.report.outsidePassage;
    report.invalid += screened.report.invalid;
    for (const question of screened.accepted) {
      taken.push(question.prompt);
      accepted.push({ ...question, level: job.level });
    }
  });
  return { accepted, report };
}
