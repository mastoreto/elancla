import { AUDIT_ACTIONS } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { uuidV7 } from "../../../../core/ids";
import { findMovementRow, type MovementRow } from "../../data";
import { laterDay } from "../../domain";
import { toDay, toMovementDto } from "../../mappers";
import { insertMovement } from "../insertMovement";
import type { TreasuryClock } from "../loadTreasuryClock";

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/**
 * Cancels counted entries with their counter-entry (D-04): the same entry in the opposite
 * direction that points at the original, dated today (or on the original's date when that is
 * still ahead, so a scheduled entry never counts; `keepOriginalDate` corrects a figure from the
 * start, as the opening balance of an account). The originals stay, marked as cancelled with
 * the reason. The caller holds the row locks and has checked that every entry can be voided.
 */
export async function cancelPostedEntries(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  entries: readonly MovementRow[],
  reason: string,
  options: { keepOriginalDate?: boolean } = {},
): Promise<void> {
  // The counter-entries of one transfer share a new group, as the entries they cancel do.
  const counterGroups = new Map<string, string>();
  for (const entry of entries) {
    const counterGroup = entry.transferGroupId
      ? (counterGroups.get(entry.transferGroupId) ??
        counterGroups
          .set(entry.transferGroupId, uuidV7())
          .get(entry.transferGroupId))
      : null;
    await insertMovement(tx, ctx, clock, {
      kind: entry.kind,
      direction: entry.direction === "IN" ? "OUT" : "IN",
      status: "POSTED",
      operationDate: options.keepOriginalDate
        ? entry.operationDate
        : toDate(laterDay(toDay(entry.operationDate), clock.today)),
      accountId: entry.accountId,
      fundId: entry.fundId,
      categoryId: entry.categoryId,
      currency: entry.currency,
      amount: entry.amount,
      concept: entry.concept,
      description: reason,
      counterpartyName: entry.counterpartyName,
      counterpartyTaxId: entry.counterpartyTaxId,
      budgetApproved: entry.budgetApproved,
      transferGroupId: counterGroup,
      voidsMovementId: entry.id,
    });
    await markVoided(tx, ctx, clock, entry, reason);
  }
}

/** Stamps the original as cancelled and audits it with its state before and after. */
export async function markVoided(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  entry: MovementRow,
  reason: string,
  nextStatus?: "VOIDED",
): Promise<void> {
  await tx.movement.update({
    where: { id: entry.id },
    data: {
      voidedAt: new Date(),
      voidedById: ctx.user.id,
      voidReason: reason,
      version: { increment: 1 },
      ...(nextStatus ? { status: nextStatus } : {}),
    },
  });
  const after = await findMovementRow(tx, ctx.organizationId, entry.id);
  await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.movement.voided,
    entity: { type: "movement", id: entry.id },
    before: toMovementDto(entry, clock.today),
    after: after ? toMovementDto(after, clock.today) : undefined,
    reason,
    metadata: { entityLabel: entry.code },
  });
}
