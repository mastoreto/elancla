import type { CashVoucherEntryDto } from "@ancla/contracts";
import type { PrintableEntryRow } from "../../data";
import {
  DIRECTION_TO_WIRE,
  DOCUMENT_STATUS_TO_WIRE,
  DOCUMENT_TYPE_TO_WIRE,
  KIND_TO_WIRE,
  PAYMENT_METHOD_TO_WIRE,
  toDay,
} from "../toMovementDto";

const MONEY_DECIMALS = 4;

export function toCashVoucherEntryDto(
  entry: PrintableEntryRow,
): CashVoucherEntryDto {
  return {
    movementId: entry.id,
    code: entry.code,
    kind: KIND_TO_WIRE[entry.kind],
    direction: DIRECTION_TO_WIRE[entry.direction],
    operationDate: toDay(entry.operationDate),
    concept: entry.concept,
    description: entry.description,
    currency: entry.currency,
    amount: entry.amount.toFixed(MONEY_DECIMALS),
    accountName: entry.account.name,
    fundName: entry.fund.name,
    categoryName: entry.category?.name ?? null,
    counterpartyName: entry.counterpartyName,
    counterpartyTaxId: entry.counterpartyTaxId,
    paymentMethod: entry.paymentMethod
      ? PAYMENT_METHOD_TO_WIRE[entry.paymentMethod]
      : null,
    paymentReference: entry.paymentReference,
    documentType: entry.documentType
      ? DOCUMENT_TYPE_TO_WIRE[entry.documentType]
      : null,
    documentNumber: entry.documentNumber,
    documentStatus: entry.documentStatus
      ? DOCUMENT_STATUS_TO_WIRE[entry.documentStatus]
      : null,
    documentNote: entry.documentNote,
    billedToOrganization: entry.billedToOrganization,
    signedByName: entry.signedByName,
    createdByName: entry.createdBy?.name ?? null,
  };
}
