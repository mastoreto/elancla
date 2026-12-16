import {
  MOVEMENT_CONCEPT_MAX_LENGTH,
  MOVEMENT_COUNTERPARTY_MAX_LENGTH,
  MOVEMENT_REASON_MAX_LENGTH,
  MOVEMENT_REASON_MIN_LENGTH,
  type MovementDetailDto,
  type MovementDocumentStatusValue,
  type MovementDocumentTypeValue,
  type UpdateMovementBody,
} from "@ancla/contracts";
import { AUTO_STATUS_OPTION, NEW_CATEGORY_OPTION, NONE_OPTION } from "../createMovementForm";

export interface EditMovementFormValues {
  concept: string;
  description: string;
  counterpartyName: string;
  counterpartyTaxId: string;
  categoryId: string;
  newCategoryName: string;
  fundId: string;
  documentType: MovementDocumentTypeValue | typeof NONE_OPTION;
  documentNumber: string;
  documentStatus: MovementDocumentStatusValue | typeof AUTO_STATUS_OPTION;
  documentNote: string;
  billedToOrganization: boolean;
  signedByName: string;
  reason: string;
}

export type EditMovementFormErrors = Partial<Record<keyof EditMovementFormValues, string>>;

export const NOTHING_CHANGED = "No cambiaste ningún dato.";
const CONCEPT_REQUIRED = "Escribe el concepto.";
const CONCEPT_TOO_LONG = `Máximo ${MOVEMENT_CONCEPT_MAX_LENGTH} caracteres.`;
const COUNTERPARTY_REQUIRED = "Un egreso dice a quién se pagó.";
const COUNTERPARTY_TOO_LONG = `Máximo ${MOVEMENT_COUNTERPARTY_MAX_LENGTH} caracteres.`;
const CATEGORY_NAME_REQUIRED = "Escribe el nombre del rubro.";
const REASON_TOO_SHORT = `Cuenta el motivo en al menos ${MOVEMENT_REASON_MIN_LENGTH} letras.`;
const REASON_TOO_LONG = `Máximo ${MOVEMENT_REASON_MAX_LENGTH} caracteres.`;

export function toEditValues(detail: MovementDetailDto): EditMovementFormValues {
  return {
    concept: detail.concept,
    description: detail.description ?? "",
    counterpartyName: detail.counterpartyName ?? "",
    counterpartyTaxId: detail.counterpartyTaxId ?? "",
    categoryId: detail.categoryId ?? NONE_OPTION,
    newCategoryName: "",
    fundId: detail.fundId,
    documentType: detail.documentType ?? NONE_OPTION,
    documentNumber: detail.documentNumber ?? "",
    documentStatus: detail.documentStatus ?? AUTO_STATUS_OPTION,
    documentNote: detail.documentNote ?? "",
    billedToOrganization: detail.billedToOrganization,
    signedByName: detail.signedByName ?? "",
    reason: "",
  };
}

export function validateEditValues(
  values: EditMovementFormValues,
  detail: Pick<MovementDetailDto, "kind">,
): EditMovementFormErrors {
  const errors: EditMovementFormErrors = {};
  const concept = values.concept.trim();
  if (!concept) errors.concept = CONCEPT_REQUIRED;
  else if (concept.length > MOVEMENT_CONCEPT_MAX_LENGTH) errors.concept = CONCEPT_TOO_LONG;
  const counterparty = values.counterpartyName.trim();
  if (detail.kind === "expense" && !counterparty) errors.counterpartyName = COUNTERPARTY_REQUIRED;
  if (counterparty.length > MOVEMENT_COUNTERPARTY_MAX_LENGTH) {
    errors.counterpartyName = COUNTERPARTY_TOO_LONG;
  }
  if (values.categoryId === NEW_CATEGORY_OPTION && !values.newCategoryName.trim()) {
    errors.newCategoryName = CATEGORY_NAME_REQUIRED;
  }
  const reason = values.reason.trim();
  if (reason.length < MOVEMENT_REASON_MIN_LENGTH) errors.reason = REASON_TOO_SHORT;
  else if (reason.length > MOVEMENT_REASON_MAX_LENGTH) errors.reason = REASON_TOO_LONG;
  return errors;
}

type Editable = Omit<UpdateMovementBody, "version" | "reason">;

const orNull = (text: string): string | null => text.trim() || null;

/** What the form says for each editable field, in the shape the API stores it. */
function toEditableFields(values: EditMovementFormValues, categoryId: string): Required<Editable> {
  return {
    concept: values.concept.trim(),
    description: orNull(values.description),
    counterpartyName: orNull(values.counterpartyName),
    counterpartyTaxId: orNull(values.counterpartyTaxId),
    categoryId,
    fundId: values.fundId,
    documentType: values.documentType === NONE_OPTION ? null : values.documentType,
    documentNumber: orNull(values.documentNumber),
    documentStatus: values.documentStatus === AUTO_STATUS_OPTION ? null : values.documentStatus,
    documentNote: orNull(values.documentNote),
    billedToOrganization: values.billedToOrganization,
    signedByName: orNull(values.signedByName),
  };
}

/** What the movement holds today, in the same shape, to see what the person really changed. */
function toCurrentFields(detail: MovementDetailDto): Required<Editable> {
  return {
    concept: detail.concept,
    description: detail.description,
    counterpartyName: detail.counterpartyName,
    counterpartyTaxId: detail.counterpartyTaxId,
    categoryId: detail.categoryId ?? NONE_OPTION,
    fundId: detail.fundId,
    documentType: detail.documentType,
    documentNumber: detail.documentNumber,
    documentStatus: detail.documentStatus,
    documentNote: detail.documentNote,
    billedToOrganization: detail.billedToOrganization,
    signedByName: detail.signedByName,
  };
}

const TRANSFER_FIELDS = ["concept", "description"] as const;

/**
 * The PATCH body with only the fields that changed (the API keeps an absent field as it is), or
 * `null` when nothing did. A transfer leg only edits its concept and description.
 */
export function toUpdateMovementBody(
  values: EditMovementFormValues,
  detail: MovementDetailDto,
  categoryId: string,
): UpdateMovementBody | null {
  const wanted = toEditableFields(values, categoryId);
  const current = toCurrentFields(detail);
  const isLedger = detail.kind === "income" || detail.kind === "expense";
  const keys = (isLedger ? Object.keys(wanted) : TRANSFER_FIELDS) as (keyof Editable)[];
  const changes: Record<string, unknown> = {};
  for (const key of keys) {
    if (wanted[key] === current[key]) continue;
    // A category the person never picked stays as it is: the API takes a uuid, not "none".
    if (key === "categoryId" && wanted.categoryId === NONE_OPTION) continue;
    changes[key] = wanted[key];
  }
  if (Object.keys(changes).length === 0) return null;
  return {
    ...changes,
    version: detail.version,
    reason: values.reason.trim(),
  } as UpdateMovementBody;
}
