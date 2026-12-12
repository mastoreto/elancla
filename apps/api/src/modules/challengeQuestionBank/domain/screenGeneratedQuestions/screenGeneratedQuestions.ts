import {
  type ChallengeQuestionContent,
  challengeQuestionContent,
} from "@ancla/contracts";
import type { PassageRange } from "../../../bible";
import { citesOnlyWithin } from "../citedVerses";
import { normalizePrompt } from "../normalizePrompt";

export interface ScreeningReport {
  duplicates: number;
  outsidePassage: number;
  invalid: number;
}

export interface ScreenedQuestions {
  accepted: ChallengeQuestionContent[];
  report: ScreeningReport;
}

interface ScreenInput {
  /** What the model returned, question by question; anything can be in there. */
  raw: readonly unknown[];
  range: PassageRange;
  /** Prompts the bank already holds for the day, in any status. */
  existingPrompts: readonly string[];
  /** The most questions to keep. */
  limit: number;
}

const ALL_OF_THE_ABOVE =
  /\b(todas|ninguna|ambas)\s+(de\s+)?(las|los)\s+(anteriores|opciones)|\b(all|none)\s+of\s+the\s+above\b/i;

const hasCatchAllOption = (question: ChallengeQuestionContent): boolean =>
  question.options.some((option) => ALL_OF_THE_ABOVE.test(option));

const citedText = (question: ChallengeQuestionContent): string =>
  `${question.prompt} ${question.explanation}`;

/**
 * Keeps the generated questions that are safe to put in front of the pastoral: valid, not a
 * repetition of one already in the bank or of another in the same answer, not citing a verse
 * outside the day's passage, and without a "todas las anteriores" option.
 */
export function screenGeneratedQuestions({
  raw,
  range,
  existingPrompts,
  limit,
}: ScreenInput): ScreenedQuestions {
  const seen = new Set(existingPrompts.map(normalizePrompt));
  const accepted: ChallengeQuestionContent[] = [];
  const report: ScreeningReport = {
    duplicates: 0,
    outsidePassage: 0,
    invalid: 0,
  };
  for (const item of raw) {
    if (accepted.length >= limit) break;
    const parsed = challengeQuestionContent.safeParse(item);
    if (!parsed.success || hasCatchAllOption(parsed.data)) {
      report.invalid += 1;
      continue;
    }
    const key = normalizePrompt(parsed.data.prompt);
    if (seen.has(key)) {
      report.duplicates += 1;
      continue;
    }
    if (!citesOnlyWithin(range, citedText(parsed.data))) {
      report.outsidePassage += 1;
      continue;
    }
    seen.add(key);
    accepted.push(parsed.data);
  }
  return { accepted, report };
}
