import type { MovementDocumentStatus, MovementDocumentType } from "@ancla/db";

interface DocumentFields {
  kind: "INCOME" | "EXPENSE";
  documentType: MovementDocumentType | null;
  documentNumber: string | null;
  documentStatus: MovementDocumentStatus | null;
}

/**
 * Whether the backing of an entry was handed in. Said explicitly, it stays as said. Otherwise an
 * expense with its document type and number is presented and one without them is pending, so the
 * Fiscal Commission finds it (D-69); an income tracks nothing unless told.
 */
export function resolveDocumentStatus(
  fields: DocumentFields,
): MovementDocumentStatus | null {
  if (fields.documentStatus) return fields.documentStatus;
  if (fields.kind !== "EXPENSE") return null;
  return fields.documentType && fields.documentNumber ? "PRESENTED" : "PENDING";
}
