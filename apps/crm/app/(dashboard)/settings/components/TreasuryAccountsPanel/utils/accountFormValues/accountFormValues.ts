import {
  type CreateTreasuryAccountBody,
  TREASURY_NAME_MAX_LENGTH,
  type TreasuryAccountDto,
  type TreasuryAccountKindValue,
  type UpdateTreasuryAccountBody,
} from "@ancla/contracts";
import { parseMoneyInput } from "@/lib/treasury/parseMoneyInput";

/** Select value that stands for "a bank the catalog does not have": its name is typed below. */
export const NEW_BANK_OPTION = "new";

export interface AccountFormValues {
  kind: TreasuryAccountKindValue;
  name: string;
  /** A bank id, `NEW_BANK_OPTION` or empty. Only a bank account uses it. */
  bankId: string;
  newBankName: string;
  number: string;
  holder: string;
  currency: string;
  openingBalance: string;
}

export interface AccountFormErrors {
  name?: string;
  bankId?: string;
  newBankName?: string;
  currency?: string;
  openingBalance?: string;
}

const NAME_REQUIRED = "Escribe un nombre.";
const NAME_TOO_LONG = `Máximo ${TREASURY_NAME_MAX_LENGTH} caracteres.`;
const BANK_REQUIRED = "Elige el banco de la cuenta.";
const CURRENCY_REQUIRED = "Elige una moneda.";
const AMOUNT_INVALID = "Usa solo números y una coma decimal, por ejemplo 1500,50.";

/** Opening balance as the person reads it: no trailing zeros the API pads on. */
function toBalanceText(openingBalance: string): string {
  const [integer = "0", fraction = ""] = openingBalance.split(".");
  const trimmed = fraction.replace(/0+$/, "");
  return trimmed ? `${integer},${trimmed.padEnd(2, "0")}` : `${integer},00`;
}

export function toAccountFormValues(
  account: TreasuryAccountDto | null,
  defaultCurrency: string,
): AccountFormValues {
  if (!account) {
    return {
      kind: "bank",
      name: "",
      bankId: "",
      newBankName: "",
      number: "",
      holder: "",
      currency: defaultCurrency,
      openingBalance: "0,00",
    };
  }
  return {
    kind: account.kind,
    name: account.name,
    bankId: account.bankId ?? "",
    newBankName: "",
    number: account.number ?? "",
    holder: account.holder ?? "",
    currency: account.currency,
    openingBalance: toBalanceText(account.openingBalance),
  };
}

export function validateAccountForm(values: AccountFormValues): AccountFormErrors {
  const errors: AccountFormErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = NAME_REQUIRED;
  else if (name.length > TREASURY_NAME_MAX_LENGTH) errors.name = NAME_TOO_LONG;
  if (!values.currency) errors.currency = CURRENCY_REQUIRED;
  if (parseMoneyInput(values.openingBalance) === null) errors.openingBalance = AMOUNT_INVALID;
  if (values.kind === "bank") {
    if (!values.bankId) errors.bankId = BANK_REQUIRED;
    if (values.bankId === NEW_BANK_OPTION && !values.newBankName.trim()) {
      errors.newBankName = NAME_REQUIRED;
    }
  }
  return errors;
}

export function hasAccountErrors(errors: AccountFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** Cash and the safe have neither a bank nor an account number. */
function bankFieldsOf(values: AccountFormValues, bankId: string | null) {
  if (values.kind !== "bank") return { bankId: null, number: null };
  return { bankId, number: values.number.trim() || null };
}

function balanceOf(values: AccountFormValues): string {
  return parseMoneyInput(values.openingBalance) ?? "0";
}

/** `bankId` is the id of the bank to use once a typed one has been created. */
export function toCreateAccountBody(
  values: AccountFormValues,
  bankId: string | null,
): CreateTreasuryAccountBody {
  return {
    kind: values.kind,
    currency: values.currency,
    name: values.name.trim(),
    holder: values.holder.trim() || null,
    openingBalance: balanceOf(values),
    ...bankFieldsOf(values, bankId),
  };
}

export function toUpdateAccountBody(
  values: AccountFormValues,
  bankId: string | null,
  version: number,
): UpdateTreasuryAccountBody {
  return {
    name: values.name.trim(),
    holder: values.holder.trim() || null,
    openingBalance: balanceOf(values),
    version,
    ...bankFieldsOf(values, bankId),
  };
}
