import {
  TREASURY_CURRENCY_CODES,
  type TreasuryCurrenciesDto,
} from "@ancla/contracts";
import type { OrganizationTreasuryRow } from "../../data";

export function toTreasuryCurrenciesDto(
  row: Pick<OrganizationTreasuryRow, "currencies">,
): TreasuryCurrenciesDto {
  const enabled = [...row.currencies].sort(
    (a, b) => rankOf(a) - rankOf(b) || a.localeCompare(b),
  );
  return { available: [...TREASURY_CURRENCY_CODES], enabled };
}

/** A currency outside the catalog (loaded by hand) goes after the known ones. */
function rankOf(code: string): number {
  const index = TREASURY_CURRENCY_CODES.findIndex((known) => known === code);
  return index === -1 ? TREASURY_CURRENCY_CODES.length : index;
}
