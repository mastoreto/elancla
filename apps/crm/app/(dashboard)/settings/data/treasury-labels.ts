import type {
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
