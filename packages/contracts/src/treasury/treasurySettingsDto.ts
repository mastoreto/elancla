import { z } from "zod";
import {
  TREASURY_MAX_APPROVAL_QUORUM,
  TREASURY_MAX_RETENTION_YEARS,
  TREASURY_MIN_RETENTION_YEARS,
} from "./treasuryConstants";

const settingsFields = {
  /** The day the system starts, with the opening balance of each account (D-69). */
  startDate: z.iso.date(),
  /** Board votes an expense needs (D-69). */
  approvalQuorum: z.number().int().min(1).max(TREASURY_MAX_APPROVAL_QUORUM),
  /** Years nothing can be erased for. */
  retentionYears: z
    .number()
    .int()
    .min(TREASURY_MIN_RETENTION_YEARS)
    .max(TREASURY_MAX_RETENTION_YEARS),
};

export const treasurySettingsDto = z.strictObject({
  ...settingsFields,
  /** Optimistic lock; 0 while the organization has not saved its settings (defaults shown). */
  version: z.number().int().min(0),
});
export type TreasurySettingsDto = z.infer<typeof treasurySettingsDto>;

/** PATCH body: the same fields plus the `version` read (409 `stale_version`). */
export const updateTreasurySettingsBody = z.strictObject({
  ...settingsFields,
  version: z.number().int().min(0),
});
export type UpdateTreasurySettingsBody = z.infer<
  typeof updateTreasurySettingsBody
>;
