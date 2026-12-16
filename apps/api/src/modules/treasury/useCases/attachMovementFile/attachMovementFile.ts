import type {
  AttachMovementFileBody,
  MovementDetailDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findMovementRow } from "../../data";
import { MovementNotEditableError } from "../../domain";
import { toDay } from "../../mappers";
import { assertPeriodOpen } from "../assertPeriodOpen";
import { linkAttachments } from "../linkAttachments";
import { loadMovementDetail } from "../loadMovementDetail";
import { loadTreasuryClock } from "../loadTreasuryClock";

/** Adds a private file (an invoice, a cash voucher) to an entry that still stands. */
export function attachMovementFile(
  ctx: AuthenticatedContext,
  id: string,
  body: AttachMovementFileBody,
): Promise<MovementDetailDto> {
  return withTransaction(db, async (tx) => {
    const clock = await loadTreasuryClock(tx, ctx.organizationId);
    const row = await findMovementRow(tx, ctx.organizationId, id);
    if (!row) throw new NotFoundError("The movement was not found");
    await assertPeriodOpen(tx, ctx.organizationId, toDay(row.operationDate));
    if (row.voidedAt || row.status === "VOIDED" || row.status === "REJECTED") {
      throw new MovementNotEditableError(
        "A voided or rejected movement takes no more files",
      );
    }
    await linkAttachments(tx, ctx, row, [body.mediaFileId]);
    return loadMovementDetail(tx, {
      organizationId: ctx.organizationId,
      id,
      clock,
      revealConfidentialNote: false,
    });
  });
}
