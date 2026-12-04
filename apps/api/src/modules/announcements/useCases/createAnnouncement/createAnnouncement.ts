import {
  AUDIT_ACTIONS,
  type CreateAnnouncementBody,
  type CreateAnnouncementResponse,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { createDraftRevision, nextRevisionNumber } from "../../../editorial";
import { findOrganizationSermonConfig } from "../../../sermons";
import { createAnnouncementRow } from "../../data";
import { buildAnnouncementDraft } from "../../domain";

/**
 * Creates an announcement: the row and its first DRAFT revision (the title in the default
 * language, with a period that starts now), all or nothing, audited. The editor completes it.
 */
export function createAnnouncement(
  ctx: AuthenticatedContext,
  { title }: CreateAnnouncementBody,
  now: Date = new Date(),
): Promise<CreateAnnouncementResponse> {
  return withTransaction(db, async (tx) => {
    const config = await findOrganizationSermonConfig(tx, ctx.organizationId);
    if (!config) throw new NotFoundError("The organization was not found");

    const announcement = await createAnnouncementRow(tx, ctx.organizationId);
    const key = {
      organizationId: ctx.organizationId,
      contentType: "ANNOUNCEMENT",
      entityId: announcement.id,
    } as const;
    await createDraftRevision(tx, {
      key,
      number: await nextRevisionNumber(tx, key),
      authorId: ctx.user.id,
      snapshot: buildAnnouncementDraft({
        locale: config.defaultLocale,
        title,
        now,
      }) as unknown as Prisma.InputJsonObject,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.announcement.created,
      entity: { type: "announcement", id: announcement.id },
      after: { id: announcement.id, title },
    });
    return { id: announcement.id };
  });
}
