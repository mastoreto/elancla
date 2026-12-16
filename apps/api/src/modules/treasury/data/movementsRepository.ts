import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export const movementInclude = {
  account: { select: { name: true } },
  fund: { select: { name: true } },
  category: { select: { name: true } },
  createdBy: { select: { name: true } },
  /** The counter-entry that cancelled this entry, when there is one. */
  voidedBy: { select: { id: true } },
  _count: { select: { attachments: true } },
} satisfies Prisma.MovementInclude;

export type MovementRow = Prisma.MovementGetPayload<{
  include: typeof movementInclude;
}>;

export function createMovementRow(
  tx: Prisma.TransactionClient,
  data: Prisma.MovementUncheckedCreateInput,
): Promise<MovementRow> {
  return tx.movement.create({ data, include: movementInclude });
}

export function findMovementRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<MovementRow | null> {
  return client.movement.findFirst({
    where: { id, organizationId },
    include: movementInclude,
  });
}

/** Every entry sharing the transfer group, oldest first (the outgoing leg comes first). */
export function findTransferGroupRows(
  client: Client,
  organizationId: string,
  transferGroupId: string,
): Promise<MovementRow[]> {
  return client.movement.findMany({
    where: { organizationId, transferGroupId },
    include: movementInclude,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

/** The entry a counter-entry cancels, and the counter-entry of a cancelled one. */
export function findVoidPairRows(
  client: Client,
  organizationId: string,
  ids: readonly string[],
): Promise<MovementRow[]> {
  return client.movement.findMany({
    where: { organizationId, id: { in: [...ids] } },
    include: movementInclude,
  });
}

/**
 * Takes the row lock of the entries so two writers (two votes, an edit and a void) queue up
 * instead of reading the same state. The ids are locked in a fixed order: no deadlocks.
 */
export async function lockMovementRows(
  tx: Prisma.TransactionClient,
  organizationId: string,
  ids: readonly string[],
): Promise<void> {
  await tx.$queryRaw`
    SELECT "id" FROM "movements"
    WHERE "organizationId" = ${organizationId}::uuid AND "id" = ANY(${[...ids]}::uuid[])
    ORDER BY "id"
    FOR UPDATE
  `;
}

/** Lock by `version`: `false` means someone saved first. */
export async function updateMovementIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  data: Prisma.MovementUncheckedUpdateManyInput,
): Promise<boolean> {
  const { count } = await tx.movement.updateMany({
    where,
    data: { ...data, version: { increment: 1 } },
  });
  return count > 0;
}

/** The live opening balance entry of an account (not cancelled, not a counter-entry). */
export function findLiveOpeningBalanceRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  accountId: string,
): Promise<MovementRow | null> {
  return tx.movement.findFirst({
    where: {
      organizationId,
      accountId,
      kind: "OPENING_BALANCE",
      voidsMovementId: null,
      voidedAt: null,
    },
    include: movementInclude,
  });
}

/** Whether the organization has written anything to the ledger yet (live or cancelled). */
export async function hasAnyMovementRow(
  client: Client,
  organizationId: string,
): Promise<boolean> {
  const row = await client.movement.findFirst({
    where: { organizationId },
    select: { id: true },
  });
  return row !== null;
}
