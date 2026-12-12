import type { ChallengeQuestionLevel } from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const WITH_REQUESTS = { requests: true } as const;

export type BatchRow = Prisma.ChallengeQuestionBatchGetPayload<{
  include: typeof WITH_REQUESTS;
}>;
export type BatchRequestRow = BatchRow["requests"][number];

export interface NewBatchRequest {
  customId: string;
  devotionalId: string;
  locale: string;
  level: ChallengeQuestionLevel;
  count: number;
}

export function createBatchRow(
  client: Client,
  input: {
    organizationId: string;
    editionId: string;
    providerBatchId: string;
    model: string;
    requests: readonly NewBatchRequest[];
  },
): Promise<BatchRow> {
  const { requests, ...fields } = input;
  return client.challengeQuestionBatch.create({
    data: { ...fields, requests: { create: [...requests] } },
    include: WITH_REQUESTS,
  });
}

/** The batches of an edition, latest first. */
export function listBatchRows(
  organizationId: string,
  editionId: string,
): Promise<BatchRow[]> {
  return db.challengeQuestionBatch.findMany({
    where: { organizationId, editionId },
    include: WITH_REQUESTS,
    orderBy: { createdAt: "desc" },
  });
}

/** Batches still waiting for their answers, of one edition, of one church or of every church. */
export function listSubmittedBatchRows(scope: {
  organizationId?: string;
  editionId?: string;
}): Promise<BatchRow[]> {
  return db.challengeQuestionBatch.findMany({
    where: { status: "SUBMITTED", ...scope },
    include: WITH_REQUESTS,
    orderBy: { createdAt: "asc" },
  });
}

/** Requests of days still waiting in a running batch, so they are not asked twice. */
export async function listInFlightRequests(
  organizationId: string,
  devotionalIds: readonly string[],
): Promise<{ devotionalId: string; level: number }[]> {
  return db.challengeQuestionRequest.findMany({
    where: {
      devotionalId: { in: [...devotionalIds] },
      status: "PENDING",
      batch: { organizationId, status: "SUBMITTED" },
    },
    select: { devotionalId: true, level: true },
  });
}

export function settleRequest(
  client: Client,
  id: string,
  outcome: { status: "COLLECTED" } | { status: "FAILED"; error: string },
): Promise<unknown> {
  return client.challengeQuestionRequest.update({
    where: { id },
    data: {
      status: outcome.status,
      error: "error" in outcome ? outcome.error : null,
    },
  });
}

export function settleBatch(
  client: Client,
  id: string,
  outcome: { status: "COMPLETED" } | { status: "FAILED"; error: string },
): Promise<unknown> {
  return client.challengeQuestionBatch.update({
    where: { id },
    data: {
      status: outcome.status,
      error: "error" in outcome ? outcome.error : null,
      completedAt: new Date(),
    },
  });
}

/** A failed batch will not answer: its waiting requests fail with it. */
export function failPendingRequests(
  client: Client,
  batchId: string,
  error: string,
): Promise<unknown> {
  return client.challengeQuestionRequest.updateMany({
    where: { batchId, status: "PENDING" },
    data: { status: "FAILED", error },
  });
}
