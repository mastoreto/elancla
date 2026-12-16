import type { PendingDocumentRowDto } from "@ancla/contracts";
import type { PrintableEntryRow } from "../../data";
import { daysBetween } from "../../domain";
import {
  DOCUMENT_TYPE_TO_WIRE,
  PAYMENT_METHOD_TO_WIRE,
  toDay,
} from "../toMovementDto";

const MONEY_DECIMALS = 4;

/** `today` is the church's current day: how long the backing has been missing counts to it. */
export function toPendingDocumentRowDto(
  entry: PrintableEntryRow,
  today: string,
): PendingDocumentRowDto {
  const operationDate = toDay(entry.operationDate);
  return {
    movementId: entry.id,
    code: entry.code,
    operationDate,
    daysPending: Math.max(0, daysBetween(operationDate, today)),
    concept: entry.concept,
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
    documentNote: entry.documentNote,
    currency: entry.currency,
    amount: entry.amount.toFixed(MONEY_DECIMALS),
    createdByName: entry.createdBy?.name ?? null,
  };
}
