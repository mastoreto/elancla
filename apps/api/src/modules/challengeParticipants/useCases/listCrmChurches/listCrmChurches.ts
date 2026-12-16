import type { CrmChurchListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { ensureHostChurch, listChurchRows } from "../../data";
import { generateChurchCode } from "../../domain";
import { toCrmChurchDto } from "../toCrmChurchDto";

/** Every church of the challenge, the host first (created here if the organization had none). */
export async function listCrmChurches(
  organizationId: string,
): Promise<CrmChurchListDto> {
  await ensureHostChurch(db, organizationId, generateChurchCode);
  const rows = await listChurchRows(db, organizationId);
  return {
    items: rows.map((row) => toCrmChurchDto(row, row._count.participants)),
  };
}
