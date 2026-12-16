import type { MovementDetailDto, VoidMovementBody } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findMovementRow,
  findTransferGroupRows,
  lockMovementRows,
  type MovementRow,
} from "../../data";
import { MovementNotVoidableError, StaleVersionError } from "../../domain";
import { toDay } from "../../mappers";
import { assertPeriodOpen } from "../assertPeriodOpen";
import { cancelPostedEntries, markVoided } from "../counterEntries";
import { loadMovementDetail } from "../loadMovementDetail";
import { loadTreasuryClock } from "../loadTreasuryClock";

function assertVoidable(row: MovementRow): void {
  if (row.voidsMovementId) {
    throw new MovementNotVoidableError("A counter-entry cannot be voided");
  }
  if (row.kind === "OPENING_BALANCE") {
    throw new MovementNotVoidableError(
      "The opening balance is changed on the account",
    );
  }
  if (row.voidedAt) {
    throw new MovementNotVoidableError("The movement is already voided");
  }
  if (row.status === "REJECTED" || row.status === "VOIDED") {
    throw new MovementNotVoidableError("The movement never counted");
  }
}

/**
 * Cancels an entry (D-04, D-69): a counted one with its counter-entry (both legs when it is a
 * transfer), a pending expense simply leaves the queue because it never counted.
 */
export function voidMovement(
  ctx: AuthenticatedContext,
  id: string,
  { version, reason }: VoidMovementBody,
): Promise<MovementDetailDto> {
  return withTransaction(db, async (tx) => {
    const clock = await loadTreasuryClock(tx, ctx.organizationId);
    const found = await findMovementRow(tx, ctx.organizationId, id);
    if (!found) throw new NotFoundError("The movement was not found");
    const legs = found.transferGroupId
      ? await findTransferGroupRows(
          tx,
          ctx.organizationId,
          found.transferGroupId,
        )
      : [found];
    // A transfer leg or a counter-entry can sit in another month than the one that was asked for.
    for (const leg of legs) {
      await assertPeriodOpen(tx, ctx.organizationId, toDay(leg.operationDate));
    }
    await lockMovementRows(
      tx,
      ctx.organizationId,
      legs.map((leg) => leg.id),
    );

    // Read again under the lock: someone may have voted, edited or voided meanwhile.
    const row = await findMovementRow(tx, ctx.organizationId, id);
    if (!row) throw new NotFoundError("The movement was not found");
    if (row.version !== version) throw new StaleVersionError();
    assertVoidable(row);

    if (row.status === "PENDING_APPROVAL") {
      await markVoided(tx, ctx, clock, row, reason, "VOIDED");
    } else {
      const liveLegs = await findTransferGroupRowsOrSelf(
        tx,
        ctx.organizationId,
        row,
      );
      await cancelPostedEntries(tx, ctx, clock, liveLegs, reason);
    }
    return loadMovementDetail(tx, {
      organizationId: ctx.organizationId,
      id,
      clock,
      revealConfidentialNote: false,
    });
  });
}

async function findTransferGroupRowsOrSelf(
  tx: Parameters<typeof findTransferGroupRows>[0],
  organizationId: string,
  row: MovementRow,
): Promise<MovementRow[]> {
  if (!row.transferGroupId) return [row];
  const group = await findTransferGroupRows(
    tx,
    organizationId,
    row.transferGroupId,
  );
  return group.filter((leg) => leg.voidedAt === null);
}
