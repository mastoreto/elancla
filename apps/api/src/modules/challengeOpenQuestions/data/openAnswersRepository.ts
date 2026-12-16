import { db, type Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const openAnswerInclude = {
  question: { select: { prompt: true, reference: true, devotionalId: true } },
  attempt: {
    select: {
      id: true,
      submittedAt: true,
      participant: { select: { displayName: true, email: true } },
    },
  },
} satisfies Prisma.ChallengeOpenAnswerInclude;

export type OpenAnswerRow = Prisma.ChallengeOpenAnswerGetPayload<{
  include: typeof openAnswerInclude;
}>;

/** The newest written answers of an edition, optionally only the ones waiting for the pastoral. */
export function listOpenAnswerRows(
  organizationId: string,
  editionId: string,
  options: { pendingOnly: boolean; take: number },
): Promise<OpenAnswerRow[]> {
  return db.challengeOpenAnswer.findMany({
    where: {
      organizationId,
      question: { devotional: { editionId } },
      ...(options.pendingOnly ? { verdict: null } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: options.take,
    include: openAnswerInclude,
  });
}

export function findOpenAnswerRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<OpenAnswerRow | null> {
  return client.challengeOpenAnswer.findFirst({
    where: { id, organizationId },
    include: openAnswerInclude,
  });
}

export interface OpenAnswerReview {
  verdict: "ALIGNED" | "PARTIAL" | "OFF";
  points: number;
  reviewedAt: Date;
}

export function saveOpenAnswerReview(
  client: Client,
  id: string,
  review: OpenAnswerReview,
): Promise<OpenAnswerRow> {
  return client.challengeOpenAnswer.update({
    where: { id },
    data: review,
    include: openAnswerInclude,
  });
}

/** The written answers of one attempt, in the order of its questions. */
export function listAttemptOpenAnswers(
  attemptId: string,
  client: Client = db,
): Promise<Prisma.ChallengeOpenAnswerGetPayload<object>[]> {
  return client.challengeOpenAnswer.findMany({
    where: { attemptId },
    orderBy: { position: "asc" },
  });
}
