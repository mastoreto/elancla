import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

const printableInclude = {
  account: { select: { name: true } },
  fund: { select: { name: true } },
  category: { select: { name: true } },
  createdBy: { select: { name: true } },
} satisfies Prisma.MovementInclude;

export type PrintableEntryRow = Prisma.MovementGetPayload<{
  include: typeof printableInclude;
}>;

export function findPrintableEntryRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<PrintableEntryRow | null> {
  return client.movement.findFirst({
    where: { id, organizationId },
    include: printableInclude,
  });
}

/**
 * Every entry that counted in the period, oldest first: posted (a cancelled entry and its
 * counter-entry both stay) and dated inside it. Pending, rejected and cancelled-while-pending
 * entries never counted. One row more than `limit` tells the report is too large.
 */
export function listLedgerEntryRows(
  client: Client,
  input: {
    organizationId: string;
    from: string;
    to: string;
    accountId?: string;
    limit: number;
  },
): Promise<PrintableEntryRow[]> {
  return client.movement.findMany({
    where: {
      organizationId: input.organizationId,
      status: "POSTED",
      operationDate: { gte: toDate(input.from), lte: toDate(input.to) },
      ...(input.accountId ? { accountId: input.accountId } : {}),
    },
    include: printableInclude,
    orderBy: [{ operationDate: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    take: input.limit + 1,
  });
}

/**
 * The expenses that went out and still lack their backing (D-69): posted, dated on or before
 * today, not cancelled and not a counter-entry. Oldest first.
 */
export function listPendingDocumentRows(
  client: Client,
  input: {
    organizationId: string;
    today: string;
    from?: string;
    to?: string;
    limit: number;
  },
): Promise<PrintableEntryRow[]> {
  const last = input.to && input.to < input.today ? input.to : input.today;
  return client.movement.findMany({
    where: {
      organizationId: input.organizationId,
      kind: "EXPENSE",
      direction: "OUT",
      status: "POSTED",
      documentStatus: "PENDING",
      voidedAt: null,
      voidsMovementId: null,
      operationDate: {
        ...(input.from ? { gte: toDate(input.from) } : {}),
        lte: toDate(last),
      },
    },
    include: printableInclude,
    orderBy: [{ operationDate: "asc" }, { id: "asc" }],
    take: input.limit + 1,
  });
}
