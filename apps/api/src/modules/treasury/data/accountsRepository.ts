import type { db, Prisma, TreasuryAccountKind } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const withBank = {
  bank: { select: { name: true } },
} satisfies Prisma.TreasuryAccountInclude;

export type AccountRow = Prisma.TreasuryAccountGetPayload<{
  include: typeof withBank;
}>;

export function listAccountRows(
  client: Client,
  organizationId: string,
  includeArchived: boolean,
): Promise<AccountRow[]> {
  return client.treasuryAccount.findMany({
    where: { organizationId, ...(includeArchived ? {} : { archivedAt: null }) },
    include: withBank,
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}

export function findAccountRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<AccountRow | null> {
  return client.treasuryAccount.findFirst({
    where: { id, organizationId },
    include: withBank,
  });
}

export async function isAccountNameTaken(
  tx: Prisma.TransactionClient,
  organizationId: string,
  name: string,
  exceptId?: string,
): Promise<boolean> {
  const found = await tx.treasuryAccount.findFirst({
    where: {
      organizationId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return found !== null;
}

interface AccountValues {
  name: string;
  bankId: string | null;
  number: string | null;
  holder: string | null;
  openingBalance: string;
}

export async function createAccountRow(
  tx: Prisma.TransactionClient,
  input: AccountValues & {
    organizationId: string;
    kind: TreasuryAccountKind;
    currency: string;
  },
): Promise<AccountRow> {
  return tx.treasuryAccount.create({ data: input, include: withBank });
}

/** Lock by `version`: `false` means someone saved first. */
export async function updateAccountIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  values: AccountValues,
): Promise<boolean> {
  const { count } = await tx.treasuryAccount.updateMany({
    where,
    data: { ...values, version: { increment: 1 } },
  });
  return count > 0;
}

export async function setAccountArchivedIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  archivedAt: Date | null,
): Promise<boolean> {
  const { count } = await tx.treasuryAccount.updateMany({
    where,
    data: { archivedAt, version: { increment: 1 } },
  });
  return count > 0;
}
