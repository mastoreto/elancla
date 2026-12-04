import {
  AUDIT_ACTIONS,
  type NewsletterIssueDto,
  type UpdateNewsletterIssueBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { StaleVersionError } from "../../../blog";
import { replaceIssueIfVersion } from "../../data";
import { IssueNotDraftError } from "../../domain";
import { toNewsletterIssueDto } from "../../mappers";
import { assertIssueInput } from "../assertIssueInput";
import { requireIssueRow } from "../requireIssueRow";
import { toIssueDto } from "../toIssueDto";

/** Replaces the posts and the texts of a draft; `version` is the one the editor loaded. */
export function updateNewsletterIssue(
  ctx: AuthenticatedContext,
  id: string,
  { version, ...body }: UpdateNewsletterIssueBody,
): Promise<NewsletterIssueDto> {
  return withTransaction(db, async (tx) => {
    const current = await requireIssueRow(tx, ctx.organizationId, id);
    if (current.status !== "DRAFT") throw new IssueNotDraftError();
    await assertIssueInput(tx, ctx.organizationId, body);

    const applied = await replaceIssueIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version },
      body,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await requireIssueRow(tx, ctx.organizationId, id);
    const after = toNewsletterIssueDto(updated, 0);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.newsletterIssue.updated,
      entity: { type: "newsletterIssue", id },
      before: toNewsletterIssueDto(current, 0),
      after,
    });
    return toIssueDto(ctx.organizationId, updated);
  });
}
