import { DomainError } from "../../../../core/errors";

/** Optimistic lock failed: someone saved the row after the editor loaded it. */
export class StaleVersionError extends DomainError {
  readonly status = 409;
  readonly code = "stale_version";

  constructor() {
    super("It changed since you loaded it; reload and try again");
  }
}

type TreasuryNameTakenCode =
  | "bank_name_taken"
  | "category_name_taken"
  | "account_name_taken"
  | "fund_name_taken";

/** Another row of the same kind already has the name (compared without case). */
export class TreasuryNameTakenError extends DomainError {
  readonly status = 409;

  constructor(
    readonly code: TreasuryNameTakenCode,
    name: string,
  ) {
    super(`"${name}" is already in use`);
  }
}

export class CurrencyNotEnabledError extends DomainError {
  readonly status = 400;
  readonly code = "currency_not_enabled";

  constructor(currency: string) {
    super(`The organization does not use the currency ${currency}`);
  }
}

type InvalidReferenceCode = "invalid_bank" | "invalid_ministry";

/** A body points at something that is missing or does not belong to the organization. */
export class InvalidTreasuryReferenceError extends DomainError {
  readonly status = 400;

  constructor(
    readonly code: InvalidReferenceCode,
    message: string,
  ) {
    super(message);
  }
}

/** A bank account needs its bank; cash and safe accounts have neither a bank nor a number. */
export class BankFieldsMismatchError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_bank_fields";

  constructor() {
    super(
      "A bank account needs a bank; cash and safe accounts have neither bank nor number",
    );
  }
}

export class FundAlreadyExistsError extends DomainError {
  readonly status = 409;
  readonly code = "fund_exists";

  constructor() {
    super("That fund already exists");
  }
}

/** Every organization keeps its general fund: movements without a fund go there (D-69). */
export class GeneralFundRequiredError extends DomainError {
  readonly status = 409;
  readonly code = "general_fund_required";

  constructor() {
    super("The general fund cannot be archived");
  }
}

/** The order must list exactly the active categories of the type. */
export class InvalidCategoryOrderError extends DomainError {
  readonly status = 400;
  readonly code = "invalid_order";

  constructor() {
    super("The order must list every active category of the type, once");
  }
}

/** A currency with active accounts cannot be turned off: their balances would have no currency. */
export class CurrencyInUseError extends DomainError {
  readonly status = 409;
  readonly code = "currency_in_use";

  constructor(currencies: readonly string[]) {
    super(`Active accounts still use ${currencies.join(", ")}`);
  }
}
