import type { db, Prisma } from "@ancla/db";
import { Prisma as PrismaRuntime } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

const periodInclude = {
  closedBy: { select: { name: true } },
  reopenings: {
    include: { reopenedBy: { select: { name: true } } },
    orderBy: { reopenedAt: "asc" },
  },
} satisfies Prisma.PeriodCloseInclude;

export type PeriodCloseRow = Prisma.PeriodCloseGetPayload<{
  include: typeof periodInclude;
}>;

const fiscalYearInclude = {
  recordedBy: { select: { name: true } },
} satisfies Prisma.FiscalYearCloseInclude;

export type FiscalYearCloseRow = Prisma.FiscalYearCloseGetPayload<{
  include: typeof fiscalYearInclude;
}>;

/**
 * Serializes closes against writes: a write to the ledger takes the lock shared (any number at
 * once), a close, a reopening or a year close takes it exclusive, so a write never slips into a
 * month that is being closed. It is released with the transaction.
 */
export async function lockPeriods(
  tx: Prisma.TransactionClient,
  organizationId: string,
  mode: "shared" | "exclusive",
): Promise<void> {
  const key = `treasury-periods:${organizationId}`;
  if (mode === "shared") {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtextextended(${key}, 0))`;
    return;
  }
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

export function findPeriodCloseRow(
  client: Client,
  organizationId: string,
  year: number,
  month: number,
): Promise<PeriodCloseRow | null> {
  return client.periodClose.findUnique({
    where: { organizationId_year_month: { organizationId, year, month } },
    include: periodInclude,
  });
}

export function listPeriodCloseRows(
  client: Client,
  organizationId: string,
  year: number,
): Promise<PeriodCloseRow[]> {
  return client.periodClose.findMany({
    where: { organizationId, year },
    include: periodInclude,
    orderBy: { month: "asc" },
  });
}

/** Whether the month is closed right now (a reopened one is not). */
export async function isMonthClosed(
  client: Client,
  organizationId: string,
  year: number,
  month: number,
): Promise<boolean> {
  const row = await client.periodClose.findFirst({
    where: { organizationId, year, month, reopenedAt: null },
    select: { id: true },
  });
  return row !== null;
}

export async function isFiscalYearClosed(
  client: Client,
  organizationId: string,
  year: number,
): Promise<boolean> {
  const row = await client.fiscalYearClose.findUnique({
    where: { organizationId_year: { organizationId, year } },
    select: { id: true },
  });
  return row !== null;
}

/** How many months of the year are closed right now, among the given ones. */
export function countClosedMonths(
  client: Client,
  organizationId: string,
  year: number,
  months: readonly number[],
): Promise<number> {
  return client.periodClose.count({
    where: {
      organizationId,
      year,
      month: { in: [...months] },
      reopenedAt: null,
    },
  });
}

/** Codes of the expenses still waiting for the board that are dated between two days (inclusive). */
export async function listPendingApprovalCodes(
  client: Client,
  organizationId: string,
  range: { from: string; to: string },
): Promise<string[]> {
  const rows = await client.movement.findMany({
    where: {
      organizationId,
      status: "PENDING_APPROVAL",
      operationDate: { gte: toDate(range.from), lte: toDate(range.to) },
    },
    select: { code: true },
    orderBy: { code: "asc" },
  });
  return rows.map((row) => row.code);
}

interface PeriodCloseValues {
  closedById: string;
  cashBalanceAtClose: Prisma.InputJsonValue;
  pendingDepositNote: string | null;
}

/** Closes the month: a new row, or the one of a month that was reopened (its reopenings stay). */
export function saveClosedPeriodRow(
  tx: Prisma.TransactionClient,
  where: { organizationId: string; year: number; month: number },
  values: PeriodCloseValues,
): Promise<PeriodCloseRow> {
  return tx.periodClose.upsert({
    where: { organizationId_year_month: where },
    create: { ...where, ...values },
    update: { ...values, closedAt: new Date(), reopenedAt: null },
    include: periodInclude,
  });
}

export async function reopenPeriodRow(
  tx: Prisma.TransactionClient,
  input: { periodCloseId: string; reason: string; reopenedById: string },
): Promise<void> {
  const reopenedAt = new Date();
  await tx.periodClose.update({
    where: { id: input.periodCloseId },
    data: { reopenedAt },
  });
  await tx.periodReopening.create({
    data: {
      periodCloseId: input.periodCloseId,
      reason: input.reason,
      reopenedById: input.reopenedById,
      reopenedAt,
    },
  });
}

export function findFiscalYearCloseRow(
  client: Client,
  organizationId: string,
  year: number,
): Promise<FiscalYearCloseRow | null> {
  return client.fiscalYearClose.findUnique({
    where: { organizationId_year: { organizationId, year } },
    include: fiscalYearInclude,
  });
}

export function createFiscalYearCloseRow(
  tx: Prisma.TransactionClient,
  data: {
    organizationId: string;
    year: number;
    assemblyDate: string;
    minutesReference: string;
    recordedById: string;
  },
): Promise<FiscalYearCloseRow> {
  return tx.fiscalYearClose.create({
    data: { ...data, assemblyDate: toDate(data.assemblyDate) },
    include: fiscalYearInclude,
  });
}

export interface CashBalance {
  currency: string;
  balance: Prisma.Decimal;
}

/** The account kinds that hold physical cash: the cash box and the safe (D-69). */
const CASH_ACCOUNT_KINDS = ["CASH", "SAFE"] as const;

/**
 * What the cash and safe accounts hold on a day, per currency (in minus out of the posted entries
 * dated on or before it). A currency with a cash account always appears, even at zero.
 */
export async function sumCashBalances(
  client: Client,
  organizationId: string,
  at: string,
): Promise<CashBalance[]> {
  const accounts = await client.treasuryAccount.findMany({
    where: { organizationId, kind: { in: [...CASH_ACCOUNT_KINDS] } },
    select: { currency: true },
  });
  const byCurrency = new Map<string, Prisma.Decimal>(
    accounts.map((account) => [account.currency, new PrismaRuntime.Decimal(0)]),
  );
  if (byCurrency.size === 0) return [];
  const groups = await client.movement.groupBy({
    by: ["currency", "direction"],
    where: {
      organizationId,
      status: "POSTED",
      operationDate: { lte: toDate(at) },
      account: { kind: { in: [...CASH_ACCOUNT_KINDS] } },
    },
    _sum: { amount: true },
  });
  for (const group of groups) {
    const sum = group._sum.amount ?? new PrismaRuntime.Decimal(0);
    const current =
      byCurrency.get(group.currency) ?? new PrismaRuntime.Decimal(0);
    byCurrency.set(
      group.currency,
      group.direction === "IN" ? current.plus(sum) : current.minus(sum),
    );
  }
  return [...byCurrency.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([currency, balance]) => ({ currency, balance }));
}
