import { db } from "@ancla/db";

interface KeyScope {
  organizationId: string;
  userId: string;
  key: string;
}

export interface StoredKey {
  id: string;
  requestHash: string;
  responseStatus: number | null;
  responseBody: unknown;
}

export type ClaimResult =
  | { claimed: true; id: string }
  | { claimed: false; existing: StoredKey };

/**
 * Takes the key for this request. The unique index decides the race: of two simultaneous requests
 * with one key exactly one inserts. An expired key is removed first, so it can be used again.
 */
export async function claimKey(
  scope: KeyScope,
  requestHash: string,
  expiresAt: Date,
): Promise<ClaimResult> {
  await db.idempotencyKey.deleteMany({
    where: { ...scope, expiresAt: { lt: new Date() } },
  });
  const { count } = await db.idempotencyKey.createMany({
    data: { ...scope, requestHash, expiresAt },
    skipDuplicates: true,
  });
  const row = await db.idempotencyKey.findUniqueOrThrow({
    where: { organizationId_userId_key: scope },
    select: {
      id: true,
      requestHash: true,
      responseStatus: true,
      responseBody: true,
    },
  });
  return count > 0
    ? { claimed: true, id: row.id }
    : { claimed: false, existing: row };
}

export async function storeResponse(
  id: string,
  response: { status: number; body: unknown },
): Promise<void> {
  await db.idempotencyKey.update({
    where: { id },
    data: {
      responseStatus: response.status,
      responseBody: response.body as object,
    },
  });
}

/** The request failed: the key is free again, so the client can fix the request and retry. */
export async function releaseKey(id: string): Promise<void> {
  await db.idempotencyKey.deleteMany({ where: { id } });
}
