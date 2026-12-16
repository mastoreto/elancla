import type { MovementDto } from "@ancla/contracts";
import type { MovementRow } from "../../data";
import {
  DIRECTION_TO_WIRE,
  DOCUMENT_STATUS_TO_WIRE,
  DOCUMENT_TYPE_TO_WIRE,
  KIND_TO_WIRE,
  PAYMENT_METHOD_TO_WIRE,
  STATUS_TO_WIRE,
} from "./movementWireValues";

const MONEY_DECIMALS = 4;
const DATE_LENGTH = "2024-01-01".length;

export const toDay = (date: Date): string =>
  date.toISOString().slice(0, DATE_LENGTH);

/** `today` is the organization's current day: a later operation date is still scheduled. */
export function toMovementDto(row: MovementRow, today: string): MovementDto {
  const operationDate = toDay(row.operationDate);
  return {
    id: row.id,
    code: row.code,
    kind: KIND_TO_WIRE[row.kind],
    direction: DIRECTION_TO_WIRE[row.direction],
    status: STATUS_TO_WIRE[row.status],
    operationDate,
    createdAt: row.createdAt.toISOString(),
    scheduled: operationDate > today,
    accountId: row.accountId,
    accountName: row.account.name,
    fundId: row.fundId,
    fundName: row.fund.name,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    currency: row.currency,
    amount: row.amount.toFixed(MONEY_DECIMALS),
    concept: row.concept,
    description: row.description,
    counterpartyName: row.counterpartyName,
    counterpartyTaxId: row.counterpartyTaxId,
    paymentMethod: row.paymentMethod
      ? PAYMENT_METHOD_TO_WIRE[row.paymentMethod]
      : null,
    paymentReference: row.paymentReference,
    documentType: row.documentType
      ? DOCUMENT_TYPE_TO_WIRE[row.documentType]
      : null,
    documentNumber: row.documentNumber,
    documentStatus: row.documentStatus
      ? DOCUMENT_STATUS_TO_WIRE[row.documentStatus]
      : null,
    documentNote: row.documentNote,
    billedToOrganization: row.billedToOrganization,
    signedByName: row.signedByName,
    budgetApproved: row.budgetApproved,
    isConfidential: row.isConfidential,
    hasDesignationNote: row.designationNote !== null,
    transferGroupId: row.transferGroupId,
    voidsMovementId: row.voidsMovementId,
    voidedByMovementId: row.voidedBy?.id ?? null,
    voided: row.voidedAt !== null,
    createdById: row.createdById,
    createdByName: row.createdBy?.name ?? null,
    attachmentCount: row._count.attachments,
    version: row.version,
  };
}
