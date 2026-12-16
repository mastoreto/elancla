import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const treasurySelect = {
  id: true,
  country: true,
  timezone: true,
  currencies: true,
  legalName: true,
  taxId: true,
  legalPersonhoodNumber: true,
  legalAddress: true,
} satisfies Prisma.OrganizationSelect;

export type OrganizationTreasuryRow = Prisma.OrganizationGetPayload<{
  select: typeof treasurySelect;
}>;

export function findOrganizationTreasuryRow(
  client: Client,
  organizationId: string,
): Promise<OrganizationTreasuryRow | null> {
  return client.organization.findUnique({
    where: { id: organizationId },
    select: treasurySelect,
  });
}

export function updateLegalFields(
  tx: Prisma.TransactionClient,
  organizationId: string,
  data: Pick<
    Prisma.OrganizationUncheckedUpdateInput,
    "legalName" | "taxId" | "legalPersonhoodNumber" | "legalAddress"
  >,
): Promise<OrganizationTreasuryRow> {
  return tx.organization.update({
    where: { id: organizationId },
    data,
    select: treasurySelect,
  });
}

export function updateCurrencies(
  tx: Prisma.TransactionClient,
  organizationId: string,
  currencies: string[],
): Promise<OrganizationTreasuryRow> {
  return tx.organization.update({
    where: { id: organizationId },
    data: { currencies },
    select: treasurySelect,
  });
}

/** Currencies of the accounts still in use (not archived). */
export async function listCurrenciesInUse(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<string[]> {
  const rows = await tx.treasuryAccount.findMany({
    where: { organizationId, archivedAt: null },
    distinct: ["currency"],
    select: { currency: true },
  });
  return rows.map((row) => row.currency);
}
