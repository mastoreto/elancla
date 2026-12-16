import type { Prisma } from "@ancla/db";

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

const purgeCandidateSelect = {
  id: true,
  code: true,
  kind: true,
  direction: true,
  status: true,
  operationDate: true,
  amount: true,
  currency: true,
  accountId: true,
  fundId: true,
  voidsMovementId: true,
  transferGroupId: true,
  attachments: {
    select: { mediaFile: { select: { id: true, key: true } } },
  },
} satisfies Prisma.MovementSelect;

export type PurgeCandidateRow = Prisma.MovementGetPayload<{
  select: typeof purgeCandidateSelect;
}>;

/** Entries dated before the day that already have a final state (a pending expense still waits). */
export function findPurgeCandidateRows(
  tx: Prisma.TransactionClient,
  organizationId: string,
  before: string,
): Promise<PurgeCandidateRow[]> {
  return tx.movement.findMany({
    where: {
      organizationId,
      operationDate: { lt: toDate(before) },
      status: { not: "PENDING_APPROVAL" },
    },
    select: purgeCandidateSelect,
    orderBy: [{ operationDate: "asc" }, { id: "asc" }],
  });
}

export function countPendingBefore(
  tx: Prisma.TransactionClient,
  organizationId: string,
  before: string,
): Promise<number> {
  return tx.movement.count({
    where: {
      organizationId,
      operationDate: { lt: toDate(before) },
      status: "PENDING_APPROVAL",
    },
  });
}

export interface LinkedRow {
  id: string;
  voidsMovementId: string | null;
  transferGroupId: string | null;
}

/** Every entry tied to the given ones: the entry a counter-entry cancels, its counter-entry and the other transfer leg. */
export async function findLinkedRows(
  tx: Prisma.TransactionClient,
  organizationId: string,
  candidates: readonly PurgeCandidateRow[],
): Promise<LinkedRow[]> {
  const ids = candidates.map((row) => row.id);
  const voided = candidates.flatMap((row) =>
    row.voidsMovementId ? [row.voidsMovementId] : [],
  );
  const groups = [
    ...new Set(candidates.flatMap((row) => row.transferGroupId ?? [])),
  ];
  return tx.movement.findMany({
    where: {
      organizationId,
      OR: [
        { id: { in: voided } },
        { voidsMovementId: { in: ids } },
        { transferGroupId: { in: groups } },
      ],
    },
    select: { id: true, voidsMovementId: true, transferGroupId: true },
  });
}

/**
 * One statement for every entry: a counter-entry and the entry it cancels go together (the
 * reference between them is checked at the end of the statement). The revisions, votes and file
 * links of the entries go with them (cascade).
 */
export async function deleteMovementRows(
  tx: Prisma.TransactionClient,
  organizationId: string,
  ids: readonly string[],
): Promise<void> {
  if (ids.length === 0) return;
  await tx.$executeRaw`
    DELETE FROM "movements"
    WHERE "organizationId" = ${organizationId}::uuid AND "id" = ANY(${[...ids]}::uuid[])
  `;
}

export async function deleteMediaFileRows(
  tx: Prisma.TransactionClient,
  ids: readonly string[],
): Promise<void> {
  if (ids.length === 0) return;
  await tx.mediaFile.deleteMany({ where: { id: { in: [...ids] } } });
}
