import type { ChurchPreviewDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { findChurchByCode } from "../findChurchByCode";

/** Name and city of the church behind a code, to confirm before joining. */
export async function previewChurch(input: {
  organizationId: string;
  code: string;
}): Promise<ChurchPreviewDto> {
  const church = await findChurchByCode(db, input.organizationId, input.code);
  return { name: church.name, city: church.city, country: church.country };
}
