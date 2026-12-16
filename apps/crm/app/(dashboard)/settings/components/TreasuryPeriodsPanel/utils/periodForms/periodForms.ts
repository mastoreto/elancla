import {
  type CloseFiscalYearBody,
  type ClosePeriodBody,
  FISCAL_YEAR_MINUTES_MAX_LENGTH,
  PERIOD_REASON_MIN_LENGTH,
  type ReopenPeriodBody,
} from "@ancla/contracts";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The note is required only when the cash did not close at zero. */
export function validatePendingDepositNote(note: string, required: boolean): string | undefined {
  if (!required || note.trim() !== "") return undefined;
  return "Indica qué ofrenda queda sin depositar.";
}

export function toClosePeriodBody(note: string): ClosePeriodBody {
  const trimmed = note.trim();
  return { pendingDepositNote: trimmed === "" ? null : trimmed };
}

export function isReopenReasonValid(reason: string): boolean {
  return reason.trim().length >= PERIOD_REASON_MIN_LENGTH;
}

export function toReopenPeriodBody(reason: string): ReopenPeriodBody {
  return { reason: reason.trim() };
}

export interface FiscalYearFormValues {
  assemblyDate: string;
  minutesReference: string;
}

export interface FiscalYearFormErrors {
  assemblyDate?: string;
  minutesReference?: string;
}

export const EMPTY_FISCAL_YEAR_VALUES: FiscalYearFormValues = {
  assemblyDate: "",
  minutesReference: "",
};

/** `today` is the treasury's current day: the assembly cannot be in the future. */
export function validateFiscalYearForm(
  values: FiscalYearFormValues,
  today: string,
): FiscalYearFormErrors {
  const errors: FiscalYearFormErrors = {};
  if (!ISO_DATE.test(values.assemblyDate)) errors.assemblyDate = "Elige la fecha de la asamblea.";
  else if (values.assemblyDate > today) {
    errors.assemblyDate = "La asamblea no puede ser en el futuro.";
  }
  const reference = values.minutesReference.trim();
  if (reference === "") errors.minutesReference = "Indica la referencia del acta.";
  else if (reference.length > FISCAL_YEAR_MINUTES_MAX_LENGTH) {
    errors.minutesReference = `Máximo ${FISCAL_YEAR_MINUTES_MAX_LENGTH} caracteres.`;
  }
  return errors;
}

export function hasFiscalYearErrors(errors: FiscalYearFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function toCloseFiscalYearBody(values: FiscalYearFormValues): CloseFiscalYearBody {
  return {
    assemblyDate: values.assemblyDate,
    minutesReference: values.minutesReference.trim(),
  };
}
