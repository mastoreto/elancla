import type { TreasurySettingsDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { findSettingsRow } from "../../data";
import { toTreasurySettingsDto } from "../../mappers";

export async function getTreasurySettings(
  organizationId: string,
): Promise<TreasurySettingsDto> {
  return toTreasurySettingsDto(await findSettingsRow(db, organizationId));
}
