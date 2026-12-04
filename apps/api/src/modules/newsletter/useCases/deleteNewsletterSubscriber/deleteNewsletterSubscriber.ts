import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { deleteSubscriberRow, findSubscriberById } from "../../data";

/**
 * Erasure (Ley 18.331): the row and its deliveries are physically deleted. The trail keeps only
 * the id, never the email or the name, so nothing personal outlives the subscriber.
 */
export function deleteNewsletterSubscriber(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  return withTransaction(db, async (tx) => {
    const current = await findSubscriberById(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The subscriber was not found");
    await deleteSubscriberRow(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.newsletterSubscriber.deleted,
      entity: { type: "newsletterSubscriber", id },
      before: { status: current.status },
    });
  });
}
