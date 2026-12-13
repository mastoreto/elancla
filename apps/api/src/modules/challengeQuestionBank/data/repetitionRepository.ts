import { db } from "@ancla/db";

export interface ServedQuizRow {
  devotionalId: string;
  level: number;
  questionIds: string[];
}

/** What each attempt of the given days was served: the input of the repetition measure. */
export function listServedQuizzes(
  organizationId: string,
  devotionalIds: readonly string[],
): Promise<ServedQuizRow[]> {
  return db.challengeQuizAttempt.findMany({
    where: {
      devotionalId: { in: [...devotionalIds] },
      devotional: { organizationId },
      NOT: { questionIds: { isEmpty: true } },
    },
    select: { devotionalId: true, level: true, questionIds: true },
  });
}
