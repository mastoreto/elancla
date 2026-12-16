import type { UpdateMovementBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import type { MovementRow } from "../../data";
import { resolveDocumentStatus } from "../../domain";
import {
  DOCUMENT_STATUS_FROM_WIRE,
  DOCUMENT_TYPE_FROM_WIRE,
} from "../../mappers";

/** The columns that change, from the fields of the body that were sent (absent means unchanged). */
export function buildMovementChanges(
  row: MovementRow,
  body: UpdateMovementBody,
): Prisma.MovementUncheckedUpdateManyInput {
  const documentType =
    body.documentType === undefined
      ? row.documentType
      : body.documentType && DOCUMENT_TYPE_FROM_WIRE[body.documentType];
  const documentNumber =
    body.documentNumber === undefined
      ? row.documentNumber
      : body.documentNumber;

  const changes: Prisma.MovementUncheckedUpdateManyInput = {
    ...(body.concept !== undefined ? { concept: body.concept } : {}),
    ...(body.description !== undefined
      ? { description: body.description }
      : {}),
    ...(body.counterpartyName !== undefined
      ? { counterpartyName: body.counterpartyName }
      : {}),
    ...(body.counterpartyTaxId !== undefined
      ? { counterpartyTaxId: body.counterpartyTaxId }
      : {}),
    ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
    ...(body.fundId !== undefined ? { fundId: body.fundId } : {}),
    ...(body.documentType !== undefined ? { documentType } : {}),
    ...(body.documentNumber !== undefined ? { documentNumber } : {}),
    ...(body.documentNote !== undefined
      ? { documentNote: body.documentNote }
      : {}),
    ...(body.billedToOrganization !== undefined
      ? { billedToOrganization: body.billedToOrganization }
      : {}),
    ...(body.signedByName !== undefined
      ? { signedByName: body.signedByName }
      : {}),
  };
  const documentStatus = nextDocumentStatus(row, body, {
    documentType: documentType ?? null,
    documentNumber,
  });
  return documentStatus === undefined
    ? changes
    : { ...changes, documentStatus };
}

/**
 * An explicit status wins. Otherwise handing in the missing document type and number turns a
 * pending expense into a presented one; an edit never moves a presented one back to pending.
 */
function nextDocumentStatus(
  row: MovementRow,
  body: UpdateMovementBody,
  merged: Pick<MovementRow, "documentType" | "documentNumber">,
): MovementRow["documentStatus"] | undefined {
  if (body.documentStatus !== undefined) {
    return body.documentStatus
      ? DOCUMENT_STATUS_FROM_WIRE[body.documentStatus]
      : null;
  }
  if (row.kind !== "EXPENSE" || row.documentStatus !== "PENDING")
    return undefined;
  const derived = resolveDocumentStatus({
    kind: "EXPENSE",
    ...merged,
    documentStatus: null,
  });
  return derived === "PRESENTED" ? "PRESENTED" : undefined;
}
