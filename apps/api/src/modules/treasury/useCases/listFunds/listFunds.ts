import type { FundListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listFundRows } from "../../data";
import { toFundDto } from "../../mappers";

/** The general fund first, then the ministries' by name. */
export async function listFunds(
  organizationId: string,
  includeArchived: boolean,
): Promise<FundListDto> {
  const rows = await listFundRows(db, organizationId, includeArchived);
  return { items: rows.map(toFundDto) };
}
