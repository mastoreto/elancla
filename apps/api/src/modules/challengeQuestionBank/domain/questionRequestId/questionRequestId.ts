import type { ChallengeQuestionLevel } from "@ancla/contracts";

const SEPARATOR = ":L";
const DEVOTIONAL_ID = /^[0-9a-f-]{36}$/;

/** The id of one request inside a batch file: the day and the level it writes questions for. */
export function questionRequestId(
  devotionalId: string,
  level: ChallengeQuestionLevel,
): string {
  return `${devotionalId}${SEPARATOR}${level}`;
}

/** Reads a request id back; `null` when it is not one of ours. */
export function parseQuestionRequestId(
  customId: string,
): { devotionalId: string; level: ChallengeQuestionLevel } | null {
  const [devotionalId, level, ...rest] = customId.split(SEPARATOR);
  if (rest.length > 0 || !devotionalId || !DEVOTIONAL_ID.test(devotionalId)) {
    return null;
  }
  if (level !== "1" && level !== "2" && level !== "3") return null;
  return { devotionalId, level: Number(level) as ChallengeQuestionLevel };
}
