import type { BankListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listBankRows } from "../../data";
import { toBankDto } from "../../mappers";
import { requireOrganization } from "../requireOrganization";

/** The suggested banks of the church's country plus the ones it added. */
export async function listBanks(organizationId: string): Promise<BankListDto> {
  const organization = await requireOrganization(db, organizationId);
  const rows = await listBankRows(db, organizationId, organization.country);
  return { items: rows.map(toBankDto) };
}
