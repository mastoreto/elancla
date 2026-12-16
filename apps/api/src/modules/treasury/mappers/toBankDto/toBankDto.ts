import type { BankDto } from "@ancla/contracts";
import type { BankRow } from "../../data";

export function toBankDto(row: BankRow): BankDto {
  return {
    id: row.id,
    name: row.name,
    country: row.country,
    custom: row.organizationId !== null,
  };
}
