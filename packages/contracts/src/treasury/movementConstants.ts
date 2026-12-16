export const MOVEMENT_KINDS = [
  "income",
  "expense",
  "account_transfer",
  "fund_transfer",
  "opening_balance",
] as const;
export type MovementKindValue = (typeof MOVEMENT_KINDS)[number];

/** Kinds a person can register; the opening balance is generated from the account. */
export const REGISTRABLE_MOVEMENT_KINDS = [
  "income",
  "expense",
  "account_transfer",
  "fund_transfer",
] as const;

export const MOVEMENT_DIRECTIONS = ["in", "out"] as const;
export type MovementDirectionValue = (typeof MOVEMENT_DIRECTIONS)[number];

export const MOVEMENT_STATUSES = [
  "posted",
  "pending_approval",
  "rejected",
  "voided",
] as const;
export type MovementStatusValue = (typeof MOVEMENT_STATUSES)[number];

export const MOVEMENT_PAYMENT_METHODS = [
  "cash",
  "transfer",
  "cheque",
  "debit_card",
  "credit_card",
  "other",
] as const;
export type MovementPaymentMethodValue =
  (typeof MOVEMENT_PAYMENT_METHODS)[number];

export const MOVEMENT_DOCUMENT_TYPES = [
  "invoice",
  "ticket",
  "receipt",
  "cash_voucher",
  "other",
] as const;
export type MovementDocumentTypeValue =
  (typeof MOVEMENT_DOCUMENT_TYPES)[number];

export const MOVEMENT_DOCUMENT_STATUSES = ["presented", "pending"] as const;
export type MovementDocumentStatusValue =
  (typeof MOVEMENT_DOCUMENT_STATUSES)[number];

export const APPROVAL_DECISIONS = ["approve", "reject"] as const;
export type ApprovalDecisionValue = (typeof APPROVAL_DECISIONS)[number];

export const MOVEMENT_CONCEPT_MAX_LENGTH = 200;
export const MOVEMENT_DESCRIPTION_MAX_LENGTH = 2000;
export const MOVEMENT_COUNTERPARTY_MAX_LENGTH = 120;
export const MOVEMENT_TAX_ID_MAX_LENGTH = 40;
export const MOVEMENT_REFERENCE_MAX_LENGTH = 120;
export const MOVEMENT_DOCUMENT_NUMBER_MAX_LENGTH = 60;
export const MOVEMENT_NOTE_MAX_LENGTH = 1000;
export const MOVEMENT_REASON_MIN_LENGTH = 3;
export const MOVEMENT_REASON_MAX_LENGTH = 500;
export const MOVEMENT_MAX_ATTACHMENTS = 10;
export const MOVEMENT_SEARCH_MAX_LENGTH = 100;

/** Header a client sends on an accounting creation so a retry never creates a second entry. */
export const IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";
