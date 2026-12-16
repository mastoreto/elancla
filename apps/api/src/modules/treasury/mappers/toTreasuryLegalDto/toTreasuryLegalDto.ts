import type { TreasuryLegalDto } from "@ancla/contracts";
import type { OrganizationTreasuryRow } from "../../data";

export function toTreasuryLegalDto(
  row: OrganizationTreasuryRow,
): TreasuryLegalDto {
  return {
    legalName: row.legalName,
    taxId: row.taxId,
    legalPersonhoodNumber: row.legalPersonhoodNumber,
    legalAddress: row.legalAddress,
  };
}
