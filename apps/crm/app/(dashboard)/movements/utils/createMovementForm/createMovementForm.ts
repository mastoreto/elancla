import {
  type CreateMovementBody,
  MOVEMENT_CONCEPT_MAX_LENGTH,
  MOVEMENT_COUNTERPARTY_MAX_LENGTH,
  type MovementDocumentStatusValue,
  type MovementDocumentTypeValue,
  type MovementPaymentMethodValue,
  type TreasuryAccountDto,
} from "@ancla/contracts";
import { parseMoneyInput } from "@/lib/treasury/parseMoneyInput";

/** The kinds a person registers; the opening balance comes from the account. */
export type CreatableKind = "income" | "expense" | "account_transfer" | "fund_transfer";

/** Select value for "no choice yet / none": a Radix select cannot hold an empty string. */
export const NONE_OPTION = "none";
/** Document status the API derives: pending until the expense has a type and a number. */
export const AUTO_STATUS_OPTION = "auto";
/** Category select value for "a category the list does not have": its name is typed below. */
export const NEW_CATEGORY_OPTION = "new";

export interface CreateMovementFormValues {
  kind: CreatableKind;
  accountId: string;
  toAccountId: string;
  fundId: string;
  fromFundId: string;
  toFundId: string;
  /** A category id, `NEW_CATEGORY_OPTION` or `NONE_OPTION`. */
  categoryId: string;
  newCategoryName: string;
  operationDate: string;
  amount: string;
  concept: string;
  description: string;
  counterpartyName: string;
  counterpartyTaxId: string;
  paymentMethod: MovementPaymentMethodValue | typeof NONE_OPTION;
  paymentReference: string;
  documentType: MovementDocumentTypeValue | typeof NONE_OPTION;
  documentNumber: string;
  documentStatus: MovementDocumentStatusValue | typeof AUTO_STATUS_OPTION;
  documentNote: string;
  billedToOrganization: boolean;
  signedByName: string;
  designationNote: string;
  isConfidential: boolean;
  budgetApproved: boolean;
}

export type CreateMovementFormErrors = Partial<Record<keyof CreateMovementFormValues, string>>;

interface FormContext {
  accounts: readonly TreasuryAccountDto[];
  generalFundId: string | null;
  /** `YYYY-MM-DD` of today in the treasury's time zone. */
  today: string;
}

const AMOUNT_INVALID = "Escribe un monto mayor que cero, por ejemplo 1500,50.";
const CONCEPT_REQUIRED = "Escribe el concepto.";
const CONCEPT_TOO_LONG = `Máximo ${MOVEMENT_CONCEPT_MAX_LENGTH} caracteres.`;
const COUNTERPARTY_REQUIRED = "Un egreso dice a quién se pagó.";
const COUNTERPARTY_TOO_LONG = `Máximo ${MOVEMENT_COUNTERPARTY_MAX_LENGTH} caracteres.`;
const ACCOUNT_REQUIRED = "Elige una cuenta.";
const CATEGORY_REQUIRED = "Elige un rubro.";
const CATEGORY_NAME_REQUIRED = "Escribe el nombre del rubro.";
const DATE_REQUIRED = "Elige la fecha de la operación.";
const NOTE_REQUIRED = "Una ofrenda confidencial lleva su comentario.";
const SAME_ACCOUNT = "Elige una cuenta distinta a la de origen.";
const CURRENCY_MISMATCH = "Las dos cuentas deben tener la misma moneda.";
const SAME_FUND = "Elige un fondo distinto al de origen.";
const FUND_REQUIRED = "Elige un fondo.";

export function isTransfer(kind: CreatableKind): boolean {
  return kind === "account_transfer" || kind === "fund_transfer";
}

export function emptyCreateValues({
  accounts,
  generalFundId,
  today,
}: FormContext): CreateMovementFormValues {
  return {
    kind: "income",
    accountId: accounts[0]?.id ?? "",
    toAccountId: "",
    fundId: generalFundId ?? "",
    fromFundId: generalFundId ?? "",
    toFundId: "",
    categoryId: NONE_OPTION,
    newCategoryName: "",
    operationDate: today,
    amount: "",
    concept: "",
    description: "",
    counterpartyName: "",
    counterpartyTaxId: "",
    paymentMethod: NONE_OPTION,
    paymentReference: "",
    documentType: NONE_OPTION,
    documentNumber: "",
    documentStatus: AUTO_STATUS_OPTION,
    documentNote: "",
    billedToOrganization: false,
    signedByName: "",
    designationNote: "",
    isConfidential: false,
    budgetApproved: false,
  };
}

const isCashbox = (account: TreasuryAccountDto): boolean => account.kind !== "bank";

/** The "Depositar" shortcut: cash to a bank account of the same currency, or `null` if none fits. */
export function depositValues(context: FormContext): CreateMovementFormValues | null {
  const active = context.accounts.filter((account) => account.archivedAt === null);
  for (const source of active.filter(isCashbox)) {
    const bank = active.find(
      (account) => account.kind === "bank" && account.currency === source.currency,
    );
    if (!bank) continue;
    return {
      ...emptyCreateValues(context),
      kind: "account_transfer",
      accountId: source.id,
      toAccountId: bank.id,
      concept: "Depósito de efectivo",
    };
  }
  return null;
}

function validateLedgerFields(
  values: CreateMovementFormValues,
  errors: CreateMovementFormErrors,
): void {
  if (values.categoryId === NONE_OPTION) errors.categoryId = CATEGORY_REQUIRED;
  if (values.categoryId === NEW_CATEGORY_OPTION && !values.newCategoryName.trim()) {
    errors.newCategoryName = CATEGORY_NAME_REQUIRED;
  }
  const counterparty = values.counterpartyName.trim();
  if (values.kind === "expense" && !counterparty) errors.counterpartyName = COUNTERPARTY_REQUIRED;
  if (counterparty.length > MOVEMENT_COUNTERPARTY_MAX_LENGTH) {
    errors.counterpartyName = COUNTERPARTY_TOO_LONG;
  }
  if (values.isConfidential && !values.designationNote.trim()) {
    errors.designationNote = NOTE_REQUIRED;
  }
}

function validateTransferFields(
  values: CreateMovementFormValues,
  accounts: readonly TreasuryAccountDto[],
  errors: CreateMovementFormErrors,
): void {
  if (values.kind === "account_transfer") {
    if (!values.toAccountId) errors.toAccountId = ACCOUNT_REQUIRED;
    else if (values.toAccountId === values.accountId) errors.toAccountId = SAME_ACCOUNT;
    else {
      const from = accounts.find((account) => account.id === values.accountId);
      const to = accounts.find((account) => account.id === values.toAccountId);
      if (from && to && from.currency !== to.currency) errors.toAccountId = CURRENCY_MISMATCH;
    }
    return;
  }
  if (!values.fromFundId) errors.fromFundId = FUND_REQUIRED;
  if (!values.toFundId) errors.toFundId = FUND_REQUIRED;
  else if (values.toFundId === values.fromFundId) errors.toFundId = SAME_FUND;
}

export function validateCreateValues(
  values: CreateMovementFormValues,
  accounts: readonly TreasuryAccountDto[],
): CreateMovementFormErrors {
  const errors: CreateMovementFormErrors = {};
  if (!values.accountId) errors.accountId = ACCOUNT_REQUIRED;
  if (!values.operationDate) errors.operationDate = DATE_REQUIRED;
  const amount = parseMoneyInput(values.amount);
  if (amount === null || Number(amount) <= 0) errors.amount = AMOUNT_INVALID;
  const concept = values.concept.trim();
  if (!concept) errors.concept = CONCEPT_REQUIRED;
  else if (concept.length > MOVEMENT_CONCEPT_MAX_LENGTH) errors.concept = CONCEPT_TOO_LONG;
  if (isTransfer(values.kind)) validateTransferFields(values, accounts, errors);
  else validateLedgerFields(values, errors);
  return errors;
}

export function hasFormErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

interface BodyParts {
  /** The id of the category (the typed one once it has been created). */
  categoryId: string;
  attachmentMediaFileIds: string[];
}

const orNull = (text: string): string | null => text.trim() || null;
const choiceOrNull = <Choice extends string>(value: Choice | typeof NONE_OPTION): Choice | null =>
  value === NONE_OPTION ? null : value;

/** The request body for already-validated values. */
export function toCreateMovementBody(
  values: CreateMovementFormValues,
  { categoryId, attachmentMediaFileIds }: BodyParts,
): CreateMovementBody {
  const common = {
    accountId: values.accountId,
    operationDate: values.operationDate,
    amount: parseMoneyInput(values.amount) ?? "0",
    concept: values.concept.trim(),
    description: orNull(values.description),
    attachmentMediaFileIds,
  };
  if (values.kind === "account_transfer") {
    return {
      kind: "account_transfer",
      ...common,
      toAccountId: values.toAccountId,
      fundId: null,
    };
  }
  if (values.kind === "fund_transfer") {
    return {
      kind: "fund_transfer",
      ...common,
      fromFundId: values.fromFundId,
      toFundId: values.toFundId,
    };
  }
  const ledger = {
    ...common,
    fundId: values.fundId || null,
    categoryId,
    counterpartyTaxId: orNull(values.counterpartyTaxId),
    paymentMethod: choiceOrNull(values.paymentMethod),
    paymentReference: orNull(values.paymentReference),
    documentType: choiceOrNull(values.documentType),
    documentNumber: orNull(values.documentNumber),
    documentStatus: values.documentStatus === AUTO_STATUS_OPTION ? null : values.documentStatus,
    documentNote: orNull(values.documentNote),
    billedToOrganization: values.billedToOrganization,
    signedByName: orNull(values.signedByName),
  };
  if (values.kind === "expense") {
    return {
      kind: "expense",
      ...ledger,
      counterpartyName: values.counterpartyName.trim(),
      budgetApproved: values.budgetApproved,
    };
  }
  return {
    kind: "income",
    ...ledger,
    counterpartyName: orNull(values.counterpartyName),
    designationNote: orNull(values.designationNote),
    isConfidential: values.isConfidential,
  };
}
