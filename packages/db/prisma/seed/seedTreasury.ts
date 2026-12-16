import type { PrismaClient, TreasuryCategoryType } from "../../src";
import {
  EL_ANCLA_EXPENSE_CATEGORIES,
  EL_ANCLA_INCOME_CATEGORIES,
  GENERAL_FUND_NAME,
  URUGUAY_BANKS,
} from "./elAnclaTreasury";

async function seedBanks(client: PrismaClient, country: string): Promise<void> {
  for (const name of URUGUAY_BANKS) {
    const existing = await client.bank.findFirst({
      where: { organizationId: null, country, name },
      select: { id: true },
    });
    if (!existing) {
      await client.bank.create({
        data: { organizationId: null, country, name },
      });
    }
  }
}

async function seedCategories(
  client: PrismaClient,
  organizationId: string,
  type: TreasuryCategoryType,
  names: readonly string[],
): Promise<void> {
  for (const [sortOrder, name] of names.entries()) {
    await client.treasuryCategory.upsert({
      where: { organizationId_type_name: { organizationId, type, name } },
      create: { organizationId, type, name, sortOrder },
      update: {},
    });
  }
}

/** One fund per ministry that has none: the CRM creates them with the ministry, the seed catches up. */
async function seedMinistryFunds(
  client: PrismaClient,
  organizationId: string,
): Promise<void> {
  const ministries = await client.ministry.findMany({
    where: { organizationId, fund: null },
    select: { id: true, name: true },
  });
  for (const ministry of ministries) {
    await client.fund.create({
      data: {
        organizationId,
        kind: "MINISTRY",
        name: ministry.name,
        ministryId: ministry.id,
      },
    });
  }
}

/**
 * Seeds the treasury base of an organization: settings with the D-69 defaults, the general fund,
 * a fund per ministry, the bank catalog of its country and the usual categories. Idempotent: rows
 * edited from the CRM are never overwritten.
 */
export async function seedTreasury(
  client: PrismaClient,
  organizationId: string,
  country: string,
): Promise<void> {
  await client.treasurySettings.upsert({
    where: { organizationId },
    create: { organizationId },
    update: {},
  });

  const general = await client.fund.findFirst({
    where: { organizationId, kind: "GENERAL" },
    select: { id: true },
  });
  if (!general) {
    await client.fund.create({
      data: { organizationId, kind: "GENERAL", name: GENERAL_FUND_NAME },
    });
  }
  await seedMinistryFunds(client, organizationId);

  await seedBanks(client, country);
  await seedCategories(
    client,
    organizationId,
    "INCOME",
    EL_ANCLA_INCOME_CATEGORIES,
  );
  await seedCategories(
    client,
    organizationId,
    "EXPENSE",
    EL_ANCLA_EXPENSE_CATEGORIES,
  );
}
