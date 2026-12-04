import {
  AUDIT_ACTIONS,
  type NewsletterIssueDto,
  type UpsertNewsletterIssueBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { createIssueRow } from "../../data";
import { toNewsletterIssueDto } from "../../mappers";
import { assertIssueInput } from "../assertIssueInput";

/** A new draft: nobody has it yet, so it starts with nothing pending to compare. */
export function createNewsletterIssue(
  ctx: AuthenticatedContext,
  body: UpsertNewsletterIssueBody,
): Promise<NewsletterIssueDto> {
  return withTransaction(db, async (tx) => {
    await assertIssueInput(tx, ctx.organizationId, body);
    const row = await createIssueRow(tx, {
      organizationId: ctx.organizationId,
      createdById: ctx.user.id,
      body,
    });
    const created = toNewsletterIssueDto(row, 0);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.newsletterIssue.created,
      entity: { type: "newsletterIssue", id: created.id },
      after: created,
    });
    return created;
  });
}
