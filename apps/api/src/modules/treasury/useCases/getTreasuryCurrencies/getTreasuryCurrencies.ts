import type { TreasuryCurrenciesDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { toTreasuryCurrenciesDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

export async function getTreasuryCurrencies(
  organizationId: string,
): Promise<TreasuryCurrenciesDto> {
  return toTreasuryCurrenciesDto(await requireOrganization(db, organizationId));
}
