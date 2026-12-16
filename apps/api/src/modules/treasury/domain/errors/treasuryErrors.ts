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

type MovementReferenceCode =
  | "invalid_account"
  | "invalid_fund"
  | "invalid_category"
  | "category_type_mismatch"
  | "invalid_attachment";

/** A movement points at something missing, archived or of another organization. */
export class InvalidMovementReferenceError extends DomainError {
  readonly status = 400;

  constructor(
    readonly code: MovementReferenceCode,
    message: string,
  ) {
    super(message);
  }
}

/** The system starts on `TreasurySettings.startDate` (D-69): nothing can be dated before it. */
export class MovementBeforeStartDateError extends DomainError {
  readonly status = 400;
  readonly code = "before_start_date";

  constructor(startDate: string) {
    super(
      `The treasury starts on ${startDate}: earlier dates are not accepted`,
    );
  }
}

/**
 * The opening balances sit on the start date: once the ledger has entries the date is fixed, so
 * the books cannot end up split across two start dates (D-69).
 */
export class StartDateLockedError extends DomainError {
  readonly status = 409;
  readonly code = "start_date_locked";

  constructor() {
    super("The start date cannot change once the treasury has entries");
  }
}

/** Currencies are never converted (D-69): a transfer moves money inside one currency. */
export class TransferCurrencyMismatchError extends DomainError {
  readonly status = 400;
  readonly code = "transfer_currency_mismatch";

  constructor() {
    super("A transfer moves money between accounts of the same currency");
  }
}

/** The organization has no general fund to file the movement under (D-69). */
export class GeneralFundMissingError extends DomainError {
  readonly status = 409;
  readonly code = "general_fund_missing";

  constructor() {
    super("The organization has no general fund");
  }
}

/** Amount, account, currency and date are fixed: the entry is voided and registered again (D-69). */
export class FieldNotEditableError extends DomainError {
  readonly status = 400;
  readonly code = "field_not_editable";

  constructor(field: string) {
    super(
      `${field} cannot be edited on this movement; void it and register it again`,
    );
  }
}

export class CounterpartyRequiredError extends DomainError {
  readonly status = 400;
  readonly code = "counterparty_required";

  constructor() {
    super("An expense always names who was paid");
  }
}

/** Voided, rejected, counter-entries and opening balances are not edited. */
export class MovementNotEditableError extends DomainError {
  readonly status = 409;
  readonly code = "movement_not_editable";
}

export class MovementNotVoidableError extends DomainError {
  readonly status = 409;
  readonly code = "movement_not_voidable";
}

export class MovementNotPendingError extends DomainError {
  readonly status = 409;
  readonly code = "movement_not_pending";

  constructor() {
    super("Only an expense waiting for approval takes votes");
  }
}

/** Who registered an expense does not vote on it (D-69). */
export class CreatorCannotVoteError extends DomainError {
  readonly status = 403;
  readonly code = "creator_cannot_vote";

  constructor() {
    super("Who registered the expense cannot vote on it");
  }
}

export class AlreadyVotedError extends DomainError {
  readonly status = 409;
  readonly code = "already_voted";

  constructor() {
    super("You already voted on this expense");
  }
}

export class AttachmentLimitError extends DomainError {
  readonly status = 409;
  readonly code = "attachment_limit";

  constructor(limit: number) {
    super(`A movement holds at most ${limit} files`);
  }
}

/** The month of the entry was closed (D-46): reopen it, with permission and a reason, to change it. */
export class PeriodClosedError extends DomainError {
  readonly status = 409;
  readonly code = "period_closed";

  constructor(year: number, month: number) {
    super(`The month ${year}-${String(month).padStart(2, "0")} is closed`);
  }
}

/** The assembly approved the balance of the year (D-69): nothing in it changes any more. */
export class FiscalYearClosedError extends DomainError {
  readonly status = 409;
  readonly code = "fiscal_year_closed";

  constructor(year: number) {
    super(`The fiscal year ${year} was closed by the assembly and is final`);
  }
}

type PeriodStateCode =
  | "period_not_over"
  | "period_already_closed"
  | "period_not_closed"
  | "fiscal_year_already_closed"
  | "months_not_closed";

/** A period action that the state of the books does not allow right now. */
export class PeriodStateError extends DomainError {
  readonly status = 409;

  constructor(
    readonly code: PeriodStateCode,
    message: string,
  ) {
    super(message);
  }
}

/** The cash did not close at zero: the month needs a note saying which offering is still to deposit. */
export class PendingDepositNoteRequiredError extends DomainError {
  readonly status = 400;
  readonly code = "pending_deposit_note_required";

  constructor(balances: string) {
    super(
      `The cash is not at zero (${balances}): say which offering is still to deposit`,
    );
  }
}

/**
 * A month cannot close while an expense dated in it still waits for the board: a closed month
 * accepts no votes and no voids, so the expense would never leave the queue.
 */
export class PendingApprovalsInPeriodError extends DomainError {
  readonly status = 409;
  readonly code = "pending_approvals_in_period";

  constructor(codes: readonly string[]) {
    super(
      `Expenses waiting for approval are dated in this month (${codes.join(", ")}): decide them first`,
    );
  }
}

export class AssemblyDateInFutureError extends DomainError {
  readonly status = 400;
  readonly code = "assembly_date_in_future";

  constructor() {
    super("The assembly date cannot be in the future");
  }
}

/** Nothing is erased before the retention years pass (D-69). */
export class RetentionNotElapsedError extends DomainError {
  readonly status = 409;
  readonly code = "retention_not_elapsed";

  constructor(retentionYears: number, latestAllowed: string) {
    super(
      `Records are kept ${retentionYears} years: only those dated before ${latestAllowed} can be erased`,
    );
  }
}

/** A printed report is a page set: past `limit` rows the period or the filters must be narrowed. */
export class ReportTooLargeError extends DomainError {
  readonly status = 400;
  readonly code = "report_too_large";

  constructor(limit: number) {
    super(
      `The report has more than ${limit} rows; narrow the period or the filters`,
    );
  }
}

/** Only a counted income or expense has a cash voucher: not a transfer, a cancelled or pending entry. */
export class VoucherNotAvailableError extends DomainError {
  readonly status = 409;
  readonly code = "voucher_not_available";

  constructor() {
    super(
      "A cash voucher is issued for a posted income or expense that was not cancelled",
    );
  }
}
