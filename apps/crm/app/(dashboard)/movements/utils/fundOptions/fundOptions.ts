import type { FundDto } from "@ancla/contracts";

export interface FundOption {
  value: string;
  label: string;
}

/**
 * The funds a movement can be filed under: the general one (where everything goes when none is
 * chosen) and the ministries'. Project funds arrive with the projects (phase 2.5).
 */
export function fundOptions(funds: readonly FundDto[]): FundOption[] {
  return funds
    .filter((fund) => fund.archivedAt === null && fund.kind !== "project")
    .map((fund) => ({
      value: fund.id,
      label: fund.kind === "general" ? `${fund.name} (por defecto)` : fund.name,
    }));
}

export function generalFundIdOf(funds: readonly FundDto[]): string | null {
  return funds.find((fund) => fund.kind === "general")?.id ?? null;
}
