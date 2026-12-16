import { z } from "zod";
import { currencyBalanceDto } from "./balancesDto";
import {
  FISCAL_YEAR_MINUTES_MAX_LENGTH,
  MONTHS_IN_YEAR,
  PERIOD_MAX_YEAR,
  PERIOD_MIN_YEAR,
  PERIOD_NOTE_MAX_LENGTH,
  PERIOD_REASON_MIN_LENGTH,
  PERIOD_STATUSES,
  PERIOD_WARNING_CODES,
} from "./periodConstants";

const yearSchema = z.coerce
  .number()
  .int()
  .min(PERIOD_MIN_YEAR)
  .max(PERIOD_MAX_YEAR);
const monthSchema = z.coerce.number().int().min(1).max(MONTHS_IN_YEAR);

export const periodYearParams = z.object({ year: yearSchema });
export const periodMonthParams = z.object({
  year: yearSchema,
  month: monthSchema,
});

export const periodListQuery = z.strictObject({
  /** The year to list; the current one when absent. */
  year: yearSchema.optional(),
});
export type PeriodListQuery = z.infer<typeof periodListQuery>;

export const periodReopeningDto = z.strictObject({
  reason: z.string(),
  reopenedAt: z.iso.datetime(),
  reopenedByName: z.string().nullable(),
});
export type PeriodReopeningDto = z.infer<typeof periodReopeningDto>;

export const periodDto = z.strictObject({
  year: z.number().int(),
  month: z.number().int().min(1).max(MONTHS_IN_YEAR),
  status: z.enum(PERIOD_STATUSES),
  closedAt: z.iso.datetime().nullable(),
  closedByName: z.string().nullable(),
  /**
   * What the cash and safe accounts held on the last day of the month: fixed at the close for a
   * closed month, live for an open one that already ended, empty for one that is still running.
   */
  cashBalances: z.array(currencyBalanceDto),
  /** The offering still to deposit, written when the month closed with cash left (D-69). */
  pendingDepositNote: z.string().nullable(),
  reopenings: z.array(periodReopeningDto),
});
export type PeriodDto = z.infer<typeof periodDto>;

export const fiscalYearCloseDto = z.strictObject({
  year: z.number().int(),
  assemblyDate: z.iso.date(),
  minutesReference: z.string(),
  recordedAt: z.iso.datetime(),
  recordedByName: z.string().nullable(),
});
export type FiscalYearCloseDto = z.infer<typeof fiscalYearCloseDto>;

export const periodListDto = z.strictObject({
  year: z.number().int(),
  /** The twelve months of the year, January first. */
  periods: z.array(periodDto),
  /** Set once the assembly approved the balance of the year: no month of it opens again. */
  fiscalYearClose: fiscalYearCloseDto.nullable(),
});
export type PeriodListDto = z.infer<typeof periodListDto>;

export const closePeriodBody = z.strictObject({
  /** Needed when the cash does not close at zero: which offering is still to deposit. */
  pendingDepositNote: z
    .string()
    .trim()
    .max(PERIOD_NOTE_MAX_LENGTH)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .default(null),
});
export type ClosePeriodBody = z.infer<typeof closePeriodBody>;

export const periodWarningDto = z.strictObject({
  code: z.enum(PERIOD_WARNING_CODES),
  /** The cash left, per currency. */
  balances: z.array(currencyBalanceDto),
});
export type PeriodWarningDto = z.infer<typeof periodWarningDto>;

export const closePeriodResultDto = z.strictObject({
  period: periodDto,
  warnings: z.array(periodWarningDto),
});
export type ClosePeriodResultDto = z.infer<typeof closePeriodResultDto>;

export const reopenPeriodBody = z.strictObject({
  reason: z
    .string()
    .trim()
    .min(PERIOD_REASON_MIN_LENGTH)
    .max(PERIOD_NOTE_MAX_LENGTH),
});
export type ReopenPeriodBody = z.infer<typeof reopenPeriodBody>;

export const closeFiscalYearBody = z.strictObject({
  /** The day the assembly approved the balance. */
  assemblyDate: z.iso.date(),
  /** Reference of the minutes that record it. */
  minutesReference: z
    .string()
    .trim()
    .min(1)
    .max(FISCAL_YEAR_MINUTES_MAX_LENGTH),
});
export type CloseFiscalYearBody = z.infer<typeof closeFiscalYearBody>;
