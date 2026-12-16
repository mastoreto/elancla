import type {
  MovementDocumentStatusValue,
  MovementDocumentTypeValue,
  MovementKindValue,
  MovementPaymentMethodValue,
  TreasuryAccountKindValue,
  TreasuryCategoryTypeValue,
  TreasuryFundKindValue,
} from "@ancla/contracts";

export const ACCOUNT_KIND_LABELS: Record<TreasuryAccountKindValue, string> = {
  cash: "Efectivo",
  safe: "Caja fuerte",
  bank: "Banco",
};

export const FUND_KIND_LABELS: Record<TreasuryFundKindValue, string> = {
  general: "General",
  ministry: "Ministerio",
  project: "Proyecto",
};

export const CATEGORY_TYPE_LABELS: Record<TreasuryCategoryTypeValue, string> = {
  income: "Ingresos",
  expense: "Egresos",
};

export const MOVEMENT_KIND_LABELS: Record<MovementKindValue, string> = {
  income: "Ingreso",
  expense: "Egreso",
  account_transfer: "Transferencia entre cuentas",
  fund_transfer: "Transferencia entre fondos",
  opening_balance: "Saldo inicial",
};

export const PAYMENT_METHOD_LABELS: Record<MovementPaymentMethodValue, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  cheque: "Cheque",
  debit_card: "Tarjeta de débito",
  credit_card: "Tarjeta de crédito",
  other: "Otro",
};

export const DOCUMENT_TYPE_LABELS: Record<MovementDocumentTypeValue, string> = {
  invoice: "Factura",
  ticket: "Ticket",
  receipt: "Recibo",
  cash_voucher: "Comprobante de caja",
  other: "Otro",
};

export const DOCUMENT_STATUS_LABELS: Record<MovementDocumentStatusValue, string> = {
  presented: "Presentado",
  pending: "Pendiente",
};
