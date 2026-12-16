import type { MovementDetailDto, MovementRevisionDto, MovementSnapshotDto } from "@ancla/contracts";
import { DOCUMENT_STATUS_LABELS, DOCUMENT_TYPE_LABELS } from "@/lib/treasury/treasuryLabels";

export interface RevisionChange {
  label: string;
  before: string;
  after: string;
}

export interface NameLookup {
  category: (id: string) => string;
  fund: (id: string) => string;
}

const EMPTY = "—";

function text(value: string | null): string {
  return value ?? EMPTY;
}

const FIELDS: readonly {
  key: keyof MovementSnapshotDto;
  label: string;
  format: (value: MovementSnapshotDto[keyof MovementSnapshotDto], names: NameLookup) => string;
}[] = [
  { key: "concept", label: "Concepto", format: (value) => text(value as string) },
  { key: "description", label: "Descripción", format: (value) => text(value as string | null) },
  {
    key: "counterpartyName",
    label: "Contraparte",
    format: (value) => text(value as string | null),
  },
  {
    key: "counterpartyTaxId",
    label: "RUT o documento",
    format: (value) => text(value as string | null),
  },
  {
    key: "categoryId",
    label: "Rubro",
    format: (value, names) => (value ? names.category(value as string) : EMPTY),
  },
  { key: "fundId", label: "Fondo", format: (value, names) => names.fund(value as string) },
  {
    key: "documentType",
    label: "Comprobante",
    format: (value) =>
      value ? DOCUMENT_TYPE_LABELS[value as keyof typeof DOCUMENT_TYPE_LABELS] : EMPTY,
  },
  {
    key: "documentNumber",
    label: "Número del comprobante",
    format: (value) => text(value as string | null),
  },
  {
    key: "documentStatus",
    label: "Estado del respaldo",
    format: (value) =>
      value ? DOCUMENT_STATUS_LABELS[value as keyof typeof DOCUMENT_STATUS_LABELS] : EMPTY,
  },
  {
    key: "documentNote",
    label: "Motivo del respaldo pendiente",
    format: (value) => text(value as string | null),
  },
  {
    key: "billedToOrganization",
    label: "Factura con RUT de la iglesia",
    format: (value) => (value ? "Sí" : "No"),
  },
  { key: "signedByName", label: "Firmó", format: (value) => text(value as string | null) },
];

/** The fields that differ between two states of an entry, written the way a person reads them. */
export function describeRevisionChanges(
  before: MovementSnapshotDto,
  after: MovementSnapshotDto,
  names: NameLookup,
): RevisionChange[] {
  return FIELDS.filter((field) => before[field.key] !== after[field.key]).map((field) => ({
    label: field.label,
    before: field.format(before[field.key], names),
    after: field.format(after[field.key], names),
  }));
}

/** The editable part of the entry as it stands today. */
export function currentSnapshot(detail: MovementDetailDto): MovementSnapshotDto {
  return {
    concept: detail.concept,
    description: detail.description,
    counterpartyName: detail.counterpartyName,
    counterpartyTaxId: detail.counterpartyTaxId,
    categoryId: detail.categoryId,
    fundId: detail.fundId,
    documentType: detail.documentType,
    documentNumber: detail.documentNumber,
    documentStatus: detail.documentStatus,
    documentNote: detail.documentNote,
    billedToOrganization: detail.billedToOrganization,
    signedByName: detail.signedByName,
  };
}

export interface RevisionWithChanges {
  revision: MovementRevisionDto;
  changes: RevisionChange[];
}

/**
 * Each revision keeps the state an edit replaced; what the edit changed is the difference between
 * it and the state that followed (the next revision, or the entry today). Newest edit first.
 */
export function describeRevisions(
  detail: MovementDetailDto,
  names: NameLookup,
): RevisionWithChanges[] {
  const ascending = [...detail.revisions].sort((a, b) => a.version - b.version);
  return ascending
    .map((revision, index) => {
      const next = ascending[index + 1]?.snapshot ?? currentSnapshot(detail);
      return { revision, changes: describeRevisionChanges(revision.snapshot, next, names) };
    })
    .reverse();
}
