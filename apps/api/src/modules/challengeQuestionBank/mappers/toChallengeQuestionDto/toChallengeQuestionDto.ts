import type {
  ChallengeQuestionDto,
  ChallengeQuestionLevel,
} from "@ancla/contracts";
import type { QuestionRow } from "../../data";

export function toChallengeQuestionDto(row: QuestionRow): ChallengeQuestionDto {
  return {
    id: row.id,
    devotionalId: row.devotionalId,
    locale: row.locale,
    level: row.level as ChallengeQuestionLevel,
    prompt: row.prompt,
    options: row.options,
    correctIndex: row.correctIndex,
    explanation: row.explanation,
    source: row.source,
    status: row.status,
    model: row.model,
    timesServed: row.timesServed,
    timesCorrect: row.timesCorrect,
    createdAt: row.createdAt.toISOString(),
  };
}
