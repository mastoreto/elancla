import {
  AUDIT_ACTIONS,
  type MovementDetailDto,
  type UpdateMovementBody,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  createRevisionRow,
  findMovementRow,
  lockMovementRows,
  type MovementRow,
  updateMovementIfVersion,
} from "../../data";
import {
  CounterpartyRequiredError,
  FieldNotEditableError,
  MovementNotEditableError,
  StaleVersionError,
} from "../../domain";
import { toDay, toMovementDto, toMovementSnapshot } from "../../mappers";
import { assertPeriodOpen } from "../assertPeriodOpen";
import { loadMovementDetail } from "../loadMovementDetail";
import { loadTreasuryClock } from "../loadTreasuryClock";
import { resolveCategory, resolveFund } from "../resolveMovementReferences";
import { buildMovementChanges } from "./buildMovementChanges";

/** Fields that only an income or an expense has: a transfer leg keeps just its concept and description. */
const LEDGER_ONLY_FIELDS = [
  "counterpartyName",
  "counterpartyTaxId",
  "categoryId",
  "fundId",
  "documentType",
  "documentNumber",
  "documentStatus",
  "documentNote",
  "billedToOrganization",
  "signedByName",
] as const;

function assertEditable(row: MovementRow, body: UpdateMovementBody): void {
  if (row.voidsMovementId || row.kind === "OPENING_BALANCE") {
    throw new MovementNotEditableError(
      "Counter-entries and opening balances are not edited",
    );
  }
  if (row.voidedAt || row.status === "REJECTED" || row.status === "VOIDED") {
    throw new MovementNotEditableError(
      "A voided or rejected movement is not edited",
    );
  }
  const isLedgerEntry = row.kind === "INCOME" || row.kind === "EXPENSE";
  if (!isLedgerEntry) {
    const offending = LEDGER_ONLY_FIELDS.find(
      (field) => body[field] !== undefined,
    );
    if (offending) throw new FieldNotEditableError(offending);
  }
  if (row.kind === "EXPENSE" && body.counterpartyName === null) {
    throw new CounterpartyRequiredError();
  }
}

async function assertReferences(
  tx: Prisma.TransactionClient,
  organizationId: string,
  row: MovementRow,
  body: UpdateMovementBody,
): Promise<void> {
  if (body.categoryId !== undefined) {
    await resolveCategory(tx, organizationId, {
      id: body.categoryId,
      type: row.kind === "EXPENSE" ? "EXPENSE" : "INCOME",
    });
  }
  if (body.fundId !== undefined)
    await resolveFund(tx, organizationId, body.fundId);
}

/**
 * Edits the descriptive part of an entry (RF-05, D-69): with a reason, against the version the
 * editor read, keeping the previous state as a revision. Amount, account, currency and date are not
 * here: those entries are voided and registered again.
 */
export function updateMovement(
  ctx: AuthenticatedContext,
  id: string,
  body: UpdateMovementBody,
): Promise<MovementDetailDto> {
  return withTransaction(db, async (tx) => {
    const clock = await loadTreasuryClock(tx, ctx.organizationId);
    await lockMovementRows(tx, ctx.organizationId, [id]);
    const current = await findMovementRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The movement was not found");
    await assertPeriodOpen(
      tx,
      ctx.organizationId,
      toDay(current.operationDate),
    );
    if (current.version !== body.version) throw new StaleVersionError();
    assertEditable(current, body);
    await assertReferences(tx, ctx.organizationId, current, body);

    await createRevisionRow(tx, {
      movementId: id,
      version: current.version,
      snapshot: toMovementSnapshot(current),
      reason: body.reason,
      editedById: ctx.user.id,
    });
    const applied = await updateMovementIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version: body.version },
      buildMovementChanges(current, body),
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findMovementRow(tx, ctx.organizationId, id);
    if (!updated) throw new NotFoundError("The movement was not found");
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.movement.updated,
      entity: { type: "movement", id },
      before: toMovementDto(current, clock.today),
      after: toMovementDto(updated, clock.today),
      reason: body.reason,
      metadata: { entityLabel: updated.code },
    });
    return loadMovementDetail(tx, {
      organizationId: ctx.organizationId,
      id,
      clock,
      revealConfidentialNote: false,
    });
  });
}
