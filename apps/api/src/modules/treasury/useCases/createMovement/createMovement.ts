import type { CreateMovementBody, MovementDetailDto } from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import type { MovementRow } from "../../data";
import { MovementBeforeStartDateError } from "../../domain";
import { linkAttachments } from "../linkAttachments";
import { loadMovementDetail } from "../loadMovementDetail";
import { loadTreasuryClock, type TreasuryClock } from "../loadTreasuryClock";
import { registerAccountTransfer } from "../registerAccountTransfer";
import { registerFundTransfer } from "../registerFundTransfer";
import { registerLedgerEntry } from "../registerLedgerEntry";

function register(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  body: CreateMovementBody,
): Promise<MovementRow> {
  switch (body.kind) {
    case "income":
    case "expense":
      return registerLedgerEntry(tx, ctx, clock, body);
    case "account_transfer":
      return registerAccountTransfer(tx, ctx, clock, body);
    case "fund_transfer":
      return registerFundTransfer(tx, ctx, clock, body);
  }
}

/**
 * Registers an income, an expense or a transfer (D-69). A transfer is two linked entries and the
 * answer is the outgoing one; the other comes back in `linked`.
 */
export function createMovement(
  ctx: AuthenticatedContext,
  body: CreateMovementBody,
): Promise<MovementDetailDto> {
  return withTransaction(db, async (tx) => {
    const clock = await loadTreasuryClock(tx, ctx.organizationId);
    if (body.operationDate < clock.startDate) {
      throw new MovementBeforeStartDateError(clock.startDate);
    }
    const primary = await register(tx, ctx, clock, body);
    await linkAttachments(tx, ctx, primary, body.attachmentMediaFileIds);
    return loadMovementDetail(tx, {
      organizationId: ctx.organizationId,
      id: primary.id,
      clock,
      revealConfidentialNote: false,
    });
  });
}
