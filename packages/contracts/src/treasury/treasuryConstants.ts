/** Defaults of `TreasurySettings` (D-69). The database column defaults mirror them. */
export const TREASURY_DEFAULT_START_DATE = "2024-01-01";
export const TREASURY_DEFAULT_APPROVAL_QUORUM = 3;
export const TREASURY_DEFAULT_RETENTION_YEARS = 5;

/** Nothing is erased before five years (D-69), so the setting cannot go below that. */
export const TREASURY_MIN_RETENTION_YEARS = 5;
export const TREASURY_MAX_RETENTION_YEARS = 50;
export const TREASURY_MAX_APPROVAL_QUORUM = 25;

export const TREASURY_NAME_MAX_LENGTH = 80;
export const TREASURY_CATEGORY_CODE_MAX_LENGTH = 20;
export const TREASURY_ACCOUNT_NUMBER_MAX_LENGTH = 40;
export const TREASURY_HOLDER_MAX_LENGTH = 120;

export const TREASURY_ACCOUNT_KINDS = ["cash", "safe", "bank"] as const;
export type TreasuryAccountKindValue = (typeof TREASURY_ACCOUNT_KINDS)[number];

export const TREASURY_FUND_KINDS = ["general", "ministry", "project"] as const;
export type TreasuryFundKindValue = (typeof TREASURY_FUND_KINDS)[number];

export const TREASURY_CATEGORY_TYPES = ["income", "expense"] as const;
export type TreasuryCategoryTypeValue =
  (typeof TREASURY_CATEGORY_TYPES)[number];

/** The currencies a church can enable (D-18); the screen shows no rate or rounding (D-69). */
export const TREASURY_CURRENCY_CODES = [
  "UYU",
  "USD",
  "ARS",
  "BRL",
  "EUR",
] as const;
export type TreasuryCurrencyCode = (typeof TREASURY_CURRENCY_CODES)[number];
