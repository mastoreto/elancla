import { AUDIT_ACTIONS } from "@ancla/contracts";
import { nextDocumentNumber, Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { createMovementRow } from "../../data";
import { formatMovementCode, MOVEMENT_CODE_TYPE } from "../../domain";
import { toMovementDto } from "../../mappers";
import type { TreasuryClock } from "../loadTreasuryClock";
import type { BalanceImpact } from "./summarizeBalanceImpact";

const CARRY_FORWARD_CONCEPT = "Balance carried forward after retention purge";

/**
 * Replaces what the purge removed with one OPENING_BALANCE entry per (account, fund, currency),
 * dated on the cutoff day, so every balance on or after that day stays what it was (D-69: opening
 * balance plus entries is the balance). It skips the closed-period check on purpose: the days
 * erased are old and usually inside closed months or fiscal years, and the entry only restates
 * what those months already held.
 */
export async function postCarryForward(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  input: {
    clock: Pick<TreasuryClock, "today" | "year">;
    before: string;
    impacts: readonly BalanceImpact[];
  },
): Promise<string[]> {
  const codes: string[] = [];
  for (const impact of input.impacts) {
    const net = new Prisma.Decimal(impact.net);
    if (net.isZero()) continue;
    const number = await nextDocumentNumber(tx, {
      organizationId: ctx.organizationId,
      type: MOVEMENT_CODE_TYPE,
      year: input.clock.year,
    });
    const row = await createMovementRow(tx, {
      organizationId: ctx.organizationId,
      code: formatMovementCode(input.clock.year, number),
      kind: "OPENING_BALANCE",
      direction: net.isPositive() ? "IN" : "OUT",
      status: "POSTED",
      operationDate: new Date(`${input.before}T00:00:00.000Z`),
      accountId: impact.accountId,
      fundId: impact.fundId,
      currency: impact.currency,
      amount: net.abs().toFixed(),
      concept: CARRY_FORWARD_CONCEPT,
      createdById: ctx.user.id,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.movement.created,
      entity: { type: "movement", id: row.id },
      after: toMovementDto(row, input.clock.today),
      metadata: { entityLabel: row.code },
    });
    codes.push(row.code);
  }
  return codes;
}
