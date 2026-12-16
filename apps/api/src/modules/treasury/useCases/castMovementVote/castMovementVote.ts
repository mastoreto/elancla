import {
  AUDIT_ACTIONS,
  type MovementApprovalBody,
  type MovementDetailDto,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  countVotes,
  createApprovalRow,
  findMovementRow,
  lockMovementRows,
  type MovementRow,
} from "../../data";
import {
  AlreadyVotedError,
  CreatorCannotVoteError,
  decideVotes,
  MovementNotPendingError,
} from "../../domain";
import { DECISION_FROM_WIRE, toDay, toMovementDto } from "../../mappers";
import { assertPeriodOpen } from "../assertPeriodOpen";
import { loadMovementDetail } from "../loadMovementDetail";
import { loadTreasuryClock, type TreasuryClock } from "../loadTreasuryClock";

async function hasVoted(
  tx: Prisma.TransactionClient,
  movementId: string,
  userId: string,
): Promise<boolean> {
  const vote = await tx.movementApproval.findFirst({
    where: { movementId, userId },
    select: { id: true },
  });
  return vote !== null;
}

/** Settles the expense when a side reached the quorum: it posts (and counts) or it is rejected. */
async function settle(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: TreasuryClock,
  row: MovementRow,
): Promise<void> {
  const { approvals, rejections } = await countVotes(tx, row.id);
  const outcome = decideVotes({
    approvals,
    rejections,
    quorum: clock.approvalQuorum,
  });
  if (outcome === "pending") return;

  const approved = outcome === "approved";
  await tx.movement.update({
    where: { id: row.id },
    data: {
      status: approved ? "POSTED" : "REJECTED",
      version: { increment: 1 },
    },
  });
  const after = await findMovementRow(tx, ctx.organizationId, row.id);
  await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
    action: approved
      ? AUDIT_ACTIONS.movement.approved
      : AUDIT_ACTIONS.movement.rejected,
    entity: { type: "movement", id: row.id },
    before: toMovementDto(row, clock.today),
    after: after ? toMovementDto(after, clock.today) : undefined,
    metadata: {
      entityLabel: row.code,
      approvals,
      rejections,
      quorum: clock.approvalQuorum,
    },
  });
}

/**
 * A board member's vote on a pending expense (D-69). The row is locked first so two simultaneous
 * votes are counted one after the other and the quorum is never missed. Who registered the
 * expense does not vote; each member votes once.
 */
export function castMovementVote(
  ctx: AuthenticatedContext,
  id: string,
  body: MovementApprovalBody,
): Promise<MovementDetailDto> {
  return withTransaction(db, async (tx) => {
    const clock = await loadTreasuryClock(tx, ctx.organizationId);
    await lockMovementRows(tx, ctx.organizationId, [id]);
    const row = await findMovementRow(tx, ctx.organizationId, id);
    if (!row) throw new NotFoundError("The movement was not found");
    await assertPeriodOpen(tx, ctx.organizationId, toDay(row.operationDate));
    if (row.status !== "PENDING_APPROVAL" || row.voidedAt) {
      throw new MovementNotPendingError();
    }
    if (row.createdById === ctx.user.id) throw new CreatorCannotVoteError();
    if (await hasVoted(tx, id, ctx.user.id)) throw new AlreadyVotedError();

    await createApprovalRow(tx, {
      movementId: id,
      userId: ctx.user.id,
      decision: DECISION_FROM_WIRE[body.decision],
      comment: body.comment,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.movement.voteCast,
      entity: { type: "movement", id },
      metadata: { entityLabel: row.code, decision: body.decision },
    });
    await settle(tx, ctx, clock, row);
    return loadMovementDetail(tx, {
      organizationId: ctx.organizationId,
      id,
      clock,
      revealConfidentialNote: false,
    });
  });
}
