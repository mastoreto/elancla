import { AUDIT_ACTIONS } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { createFundRow } from "../../data";
import { toFundDto } from "../../mappers";

/**
 * The fund every ministry gets (D-49), created inside the transaction that creates the ministry so
 * a ministry never exists without it.
 */
export async function provisionMinistryFund(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  ministry: { id: string; name: string },
): Promise<void> {
  const fund = toFundDto(
    await createFundRow(tx, {
      organizationId: ctx.organizationId,
      kind: "MINISTRY",
      name: ministry.name,
      ministryId: ministry.id,
    }),
  );
  await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.fund.created,
    entity: { type: "fund", id: fund.id },
    after: fund,
  });
}
