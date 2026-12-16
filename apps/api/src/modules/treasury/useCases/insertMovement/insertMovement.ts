import { AUDIT_ACTIONS } from "@ancla/contracts";
import { nextDocumentNumber, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { createMovementRow, type MovementRow } from "../../data";
import { formatMovementCode, MOVEMENT_CODE_TYPE } from "../../domain";
import { toMovementDto } from "../../mappers";
import type { TreasuryClock } from "../loadTreasuryClock";

/** Everything of a new entry except what the system sets: the tenant, the code and the creator. */
export type NewMovementData = Omit<
  Prisma.MovementUncheckedCreateInput,
  "id" | "organizationId" | "code" | "createdById"
>;

/**
 * Writes one entry of the ledger with its gap-free code and its audit row in the caller's
 * transaction (D-03): a rollback releases the number and the trail together with the entry.
 */
export async function insertMovement(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  clock: Pick<TreasuryClock, "today" | "year">,
  data: NewMovementData,
): Promise<MovementRow> {
  const number = await nextDocumentNumber(tx, {
    organizationId: ctx.organizationId,
    type: MOVEMENT_CODE_TYPE,
    year: clock.year,
  });
  const row = await createMovementRow(tx, {
    ...data,
    organizationId: ctx.organizationId,
    code: formatMovementCode(clock.year, number),
    createdById: ctx.user.id,
  });
  await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.movement.created,
    entity: { type: "movement", id: row.id },
    after: toMovementDto(row, clock.today),
    metadata: { entityLabel: row.code },
  });
  return row;
}
