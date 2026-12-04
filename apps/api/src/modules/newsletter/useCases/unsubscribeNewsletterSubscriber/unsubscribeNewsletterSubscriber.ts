import { AUDIT_ACTIONS, type NewsletterSubscriberDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { findSubscriberById, updateSubscriberRow } from "../../data";
import { toNewsletterSubscriberDto } from "../../mappers";

/** An editor takes someone off the list (they asked by other means). Already off is a no-op. */
export function unsubscribeNewsletterSubscriber(
  ctx: AuthenticatedContext,
  id: string,
): Promise<NewsletterSubscriberDto> {
  return withTransaction(db, async (tx) => {
    const current = await findSubscriberById(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The subscriber was not found");
    if (current.status === "UNSUBSCRIBED") {
      return toNewsletterSubscriberDto(current);
    }
    const updated = await updateSubscriberRow(tx, id, {
      status: "UNSUBSCRIBED",
      unsubscribedAt: new Date(),
      confirmTokenHash: null,
      confirmTokenExpiresAt: null,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.newsletterSubscriber.unsubscribed,
      entity: { type: "newsletterSubscriber", id },
      before: { status: current.status },
      after: { status: updated.status },
    });
    return toNewsletterSubscriberDto(updated);
  });
}
