import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export type BankRow = Prisma.BankGetPayload<object>;

/** The catalog of the country (no owner) plus the banks the organization added. */
function visibleTo(organizationId: string, country: string) {
  return {
    OR: [{ organizationId: null, country }, { organizationId }],
  } satisfies Prisma.BankWhereInput;
}

export function listBankRows(
  client: Client,
  organizationId: string,
  country: string,
): Promise<BankRow[]> {
  return client.bank.findMany({
    where: visibleTo(organizationId, country),
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}

export function findVisibleBankRow(
  client: Client,
  organizationId: string,
  country: string,
  id: string,
): Promise<BankRow | null> {
  return client.bank.findFirst({
    where: { id, ...visibleTo(organizationId, country) },
  });
}

export async function isBankNameTaken(
  tx: Prisma.TransactionClient,
  organizationId: string,
  country: string,
  name: string,
): Promise<boolean> {
  const found = await tx.bank.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...visibleTo(organizationId, country),
    },
    select: { id: true },
  });
  return found !== null;
}

export function createBankRow(
  tx: Prisma.TransactionClient,
  input: { organizationId: string; country: string; name: string },
): Promise<BankRow> {
  return tx.bank.create({ data: input });
}
