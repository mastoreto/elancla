import type {
  ApprovalDecisionValue,
  MovementDirectionValue,
  MovementDocumentStatusValue,
  MovementDocumentTypeValue,
  MovementKindValue,
  MovementPaymentMethodValue,
  MovementStatusValue,
} from "@ancla/contracts";
import type {
  ApprovalDecision,
  MovementDirection,
  MovementDocumentStatus,
  MovementDocumentType,
  MovementKind,
  MovementPaymentMethod,
  MovementStatus,
} from "@ancla/db";

export const KIND_TO_WIRE: Record<MovementKind, MovementKindValue> = {
  INCOME: "income",
  EXPENSE: "expense",
  ACCOUNT_TRANSFER: "account_transfer",
  FUND_TRANSFER: "fund_transfer",
  OPENING_BALANCE: "opening_balance",
};

export const DIRECTION_TO_WIRE: Record<
  MovementDirection,
  MovementDirectionValue
> = { IN: "in", OUT: "out" };

export const STATUS_TO_WIRE: Record<MovementStatus, MovementStatusValue> = {
  POSTED: "posted",
  PENDING_APPROVAL: "pending_approval",
  REJECTED: "rejected",
  VOIDED: "voided",
};

export const PAYMENT_METHOD_TO_WIRE: Record<
  MovementPaymentMethod,
  MovementPaymentMethodValue
> = {
  CASH: "cash",
  TRANSFER: "transfer",
  CHEQUE: "cheque",
  DEBIT_CARD: "debit_card",
  CREDIT_CARD: "credit_card",
  OTHER: "other",
};

export const DOCUMENT_TYPE_TO_WIRE: Record<
  MovementDocumentType,
  MovementDocumentTypeValue
> = {
  INVOICE: "invoice",
  TICKET: "ticket",
  RECEIPT: "receipt",
  CASH_VOUCHER: "cash_voucher",
  OTHER: "other",
};

export const DOCUMENT_STATUS_TO_WIRE: Record<
  MovementDocumentStatus,
  MovementDocumentStatusValue
> = { PRESENTED: "presented", PENDING: "pending" };

export const DECISION_TO_WIRE: Record<ApprovalDecision, ApprovalDecisionValue> =
  { APPROVE: "approve", REJECT: "reject" };

/** Inverse maps: the wire value written by the client back to the stored enum. */
const invert = <Key extends string, Value extends string>(
  record: Record<Key, Value>,
): Record<Value, Key> =>
  Object.fromEntries(
    Object.entries<Value>(record).map(([key, value]) => [value, key]),
  ) as Record<Value, Key>;

export const PAYMENT_METHOD_FROM_WIRE = invert(PAYMENT_METHOD_TO_WIRE);
export const DOCUMENT_TYPE_FROM_WIRE = invert(DOCUMENT_TYPE_TO_WIRE);
export const DOCUMENT_STATUS_FROM_WIRE = invert(DOCUMENT_STATUS_TO_WIRE);
export const DECISION_FROM_WIRE = invert(DECISION_TO_WIRE);
