import { z } from "zod";
import { PERIOD_REASON_MIN_LENGTH } from "./periodConstants";

export const RETENTION_REASON_MAX_LENGTH = 500;

/** Erases the entries dated before `before`; the API refuses a date inside the retention period (D-69). */
export const purgeRetentionBody = z.strictObject({
  before: z.iso.date(),
  reason: z
    .string()
    .trim()
    .min(PERIOD_REASON_MIN_LENGTH)
    .max(RETENTION_REASON_MAX_LENGTH),
});
export type PurgeRetentionBody = z.infer<typeof purgeRetentionBody>;

export const purgeRetentionResultDto = z.strictObject({
  before: z.iso.date(),
  deletedMovements: z.number().int().min(0),
  deletedFiles: z.number().int().min(0),
  /** Old entries that stayed: pending expenses and entries linked to a newer one. */
  keptMovements: z.number().int().min(0),
});
export type PurgeRetentionResultDto = z.infer<typeof purgeRetentionResultDto>;
