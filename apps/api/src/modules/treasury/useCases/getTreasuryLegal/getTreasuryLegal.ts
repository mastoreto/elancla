import type { TreasuryLegalDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { toTreasuryLegalDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

export async function getTreasuryLegal(
  organizationId: string,
): Promise<TreasuryLegalDto> {
  return toTreasuryLegalDto(await requireOrganization(db, organizationId));
}
