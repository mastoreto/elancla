/** Oldest and newest year the period routes accept: a sanity bound, the start date is the real floor. */
export const PERIOD_MIN_YEAR = 2000;
export const PERIOD_MAX_YEAR = 2100;
export const MONTHS_IN_YEAR = 12;

export const PERIOD_NOTE_MAX_LENGTH = 500;
export const PERIOD_REASON_MIN_LENGTH = 3;
export const FISCAL_YEAR_MINUTES_MAX_LENGTH = 200;

/** Cash that does not close at zero (D-69): the one warning a month close can carry. */
export const PERIOD_WARNING_CODES = ["cash_not_zero"] as const;
export type PeriodWarningCode = (typeof PERIOD_WARNING_CODES)[number];

export const PERIOD_STATUSES = ["open", "closed"] as const;
export type PeriodStatus = (typeof PERIOD_STATUSES)[number];
