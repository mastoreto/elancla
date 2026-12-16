import type { TreasuryCategoryListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listCategoryRows } from "../../data";
import { toTreasuryCategoryDto } from "../../mappers";

/** Income first, then expense; each in its chosen order. */
export async function listTreasuryCategories(
  organizationId: string,
  includeArchived: boolean,
): Promise<TreasuryCategoryListDto> {
  const rows = await listCategoryRows(db, organizationId, includeArchived);
  return { items: rows.map(toTreasuryCategoryDto) };
}
