import type { CreateExpenseBody, CreateIncomeBody } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import type { MovementRow } from "../../data";
import { resolveDocumentStatus } from "../../domain";
import {
  DOCUMENT_STATUS_FROM_WIRE,
  DOCUMENT_TYPE_FROM_WIRE,
  PAYMENT_METHOD_FROM_WIRE,
} from "../../mappers";
import { insertMovement } from "../insertMovement";
import type { TreasuryClock } from "../loadTreasuryClock";
import {
  resolveAccount,
  resolveCategory,
  resolveFund,
} from "../resolveMovementReferences";

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/**
 * An income or an expense. An expense that does not run against an approved budget waits for the
 * board's votes and does not count in balances until it gets them (D-69).
 */
export async function registerLedgerEntry(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  body: CreateIncomeBody | CreateExpenseBody,
): Promise<MovementRow> {
  const isExpense = body.kind === "expense";
  const account = await resolveAccount(tx, ctx.organizationId, body.accountId);
  const fund = await resolveFund(tx, ctx.organizationId, body.fundId);
  const category = await resolveCategory(tx, ctx.organizationId, {
    id: body.categoryId,
    type: isExpense ? "EXPENSE" : "INCOME",
  });
  const documentType = body.documentType
    ? DOCUMENT_TYPE_FROM_WIRE[body.documentType]
    : null;
  const requestedStatus = body.documentStatus
    ? DOCUMENT_STATUS_FROM_WIRE[body.documentStatus]
    : null;

  return insertMovement(tx, ctx, clock, {
    kind: isExpense ? "EXPENSE" : "INCOME",
    direction: isExpense ? "OUT" : "IN",
    status: isExpense && !body.budgetApproved ? "PENDING_APPROVAL" : "POSTED",
    operationDate: toDate(body.operationDate),
    accountId: account.id,
    fundId: fund.id,
    categoryId: category.id,
    currency: account.currency,
    amount: body.amount,
    concept: body.concept,
    description: body.description,
    counterpartyName: body.counterpartyName,
    counterpartyTaxId: body.counterpartyTaxId,
    paymentMethod: body.paymentMethod
      ? PAYMENT_METHOD_FROM_WIRE[body.paymentMethod]
      : null,
    paymentReference: body.paymentReference,
    documentType,
    documentNumber: body.documentNumber,
    documentStatus: resolveDocumentStatus({
      kind: isExpense ? "EXPENSE" : "INCOME",
      documentType,
      documentNumber: body.documentNumber,
      documentStatus: requestedStatus,
    }),
    documentNote: body.documentNote,
    billedToOrganization: body.billedToOrganization,
    signedByName: body.signedByName,
    budgetApproved: isExpense ? body.budgetApproved : false,
    designationNote: isExpense ? null : body.designationNote,
    isConfidential: isExpense ? false : body.isConfidential,
  });
}
