import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { softDeleteIssue } from "../../data";
import { IssueNotDraftError } from "../../domain";
import { toNewsletterIssueDto } from "../../mappers";
import { requireIssueRow } from "../requireIssueRow";

/** Logical delete of a draft. One that started sending (or finished) is history and stays. */
export function deleteNewsletterIssue(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  return withTransaction(db, async (tx) => {
    const current = await requireIssueRow(tx, ctx.organizationId, id);
    if (current.status !== "DRAFT") throw new IssueNotDraftError();
    await softDeleteIssue(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.newsletterIssue.deleted,
      entity: { type: "newsletterIssue", id },
      before: toNewsletterIssueDto(current, 0),
    });
  });
}
