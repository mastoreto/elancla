import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export type TreasurySettingsRow = Prisma.TreasurySettingsGetPayload<object>;

export function findSettingsRow(
  client: Client,
  organizationId: string,
): Promise<TreasurySettingsRow | null> {
  return client.treasurySettings.findUnique({ where: { organizationId } });
}

interface SettingsValues {
  startDate: Date;
  approvalQuorum: number;
  retentionYears: number;
}

export function createSettingsRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  values: SettingsValues,
): Promise<TreasurySettingsRow> {
  return tx.treasurySettings.create({ data: { organizationId, ...values } });
}

/** Lock by `version`: `false` means someone saved first. */
export async function updateSettingsIfVersion(
  tx: Prisma.TransactionClient,
  where: { organizationId: string; version: number },
  values: SettingsValues,
): Promise<boolean> {
  const { count } = await tx.treasurySettings.updateMany({
    where,
    data: { ...values, version: { increment: 1 } },
  });
  return count > 0;
}
