import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

const treasurySelect = {
  id: true,
  country: true,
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
