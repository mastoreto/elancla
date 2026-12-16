import {
  TREASURY_DEFAULT_APPROVAL_QUORUM,
  TREASURY_DEFAULT_RETENTION_YEARS,
  TREASURY_DEFAULT_START_DATE,
  type TreasurySettingsDto,
} from "@ancla/contracts";
import type { TreasurySettingsRow } from "../../data";

const DATE_LENGTH = "2024-01-01".length;

/** Until the organization saves its settings, the D-69 defaults answer with version 0. */
export function toTreasurySettingsDto(
  row: TreasurySettingsRow | null,
): TreasurySettingsDto {
  if (!row) {
    return {
      startDate: TREASURY_DEFAULT_START_DATE,
      approvalQuorum: TREASURY_DEFAULT_APPROVAL_QUORUM,
      retentionYears: TREASURY_DEFAULT_RETENTION_YEARS,
      version: 0,
    };
  }
  return {
    startDate: row.startDate.toISOString().slice(0, DATE_LENGTH),
    approvalQuorum: row.approvalQuorum,
    retentionYears: row.retentionYears,
    version: row.version,
  };
}
