import type { TreasuryAccountListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listAccountRows } from "../../data";
import { toTreasuryAccountDto } from "../../mappers";

export async function listTreasuryAccounts(
  organizationId: string,
  includeArchived: boolean,
): Promise<TreasuryAccountListDto> {
  const rows = await listAccountRows(db, organizationId, includeArchived);
  return { items: rows.map(toTreasuryAccountDto) };
}
