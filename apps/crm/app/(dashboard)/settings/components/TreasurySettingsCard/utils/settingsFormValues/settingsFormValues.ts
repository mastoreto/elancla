import {
  TREASURY_MAX_APPROVAL_QUORUM,
  TREASURY_MAX_RETENTION_YEARS,
  TREASURY_MIN_RETENTION_YEARS,
  type TreasurySettingsDto,
  type UpdateTreasurySettingsBody,
} from "@ancla/contracts";

export interface SettingsFormValues {
  startDate: string;
  approvalQuorum: string;
  retentionYears: string;
}

export interface SettingsFormErrors {
  startDate?: string;
  approvalQuorum?: string;
  retentionYears?: string;
}

const WHOLE_NUMBER = /^\d{1,3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function toSettingsFormValues(settings: TreasurySettingsDto): SettingsFormValues {
  return {
    startDate: settings.startDate,
    approvalQuorum: String(settings.approvalQuorum),
    retentionYears: String(settings.retentionYears),
  };
}

function numberError(text: string, min: number, max: number): string | undefined {
  const trimmed = text.trim();
  if (!WHOLE_NUMBER.test(trimmed)) return "Escribe un número entero.";
  const value = Number(trimmed);
  if (value < min || value > max) return `Debe estar entre ${min} y ${max}.`;
  return undefined;
}

export function validateSettingsForm(values: SettingsFormValues): SettingsFormErrors {
  const errors: SettingsFormErrors = {};
  if (!ISO_DATE.test(values.startDate)) errors.startDate = "Elige la fecha de arranque.";
  const quorum = numberError(values.approvalQuorum, 1, TREASURY_MAX_APPROVAL_QUORUM);
  if (quorum) errors.approvalQuorum = quorum;
  const retention = numberError(
    values.retentionYears,
    TREASURY_MIN_RETENTION_YEARS,
    TREASURY_MAX_RETENTION_YEARS,
  );
  if (retention) errors.retentionYears = retention;
  return errors;
}

export function hasSettingsErrors(errors: SettingsFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function toUpdateSettingsBody(
  values: SettingsFormValues,
  version: number,
): UpdateTreasurySettingsBody {
  return {
    startDate: values.startDate,
    approvalQuorum: Number(values.approvalQuorum),
    retentionYears: Number(values.retentionYears),
    version,
  };
}
