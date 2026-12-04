import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  changeRevision,
  findLiveRevision,
  findWorkingRevision,
} from "../../../editorial";
import { deleteAnnouncementRow, findAnnouncementRow } from "../../data";
import { AnnouncementLiveError } from "../../domain";

/**
 * Deletes an announcement that is not live. One with a live revision (published or paused) is
 * already known to the public site, so it is refused (409 `announcement_live`). A draft left
 * behind is retired (`SUPERSEDED`), so it never reaches the inbox of a row that no longer exists:
 * the runtime role cannot delete revisions, the history is kept.
 */
export function deleteAnnouncement(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  return withTransaction(db, async (tx) => {
    const current = await findAnnouncementRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The announcement was not found");
    const key = {
      organizationId: ctx.organizationId,
      contentType: "ANNOUNCEMENT",
      entityId: id,
    } as const;
    if (await findLiveRevision(tx, key)) throw new AnnouncementLiveError();

    const working = await findWorkingRevision(tx, key);
    if (working) {
      await changeRevision(tx, {
        organizationId: ctx.organizationId,
        id: working.id,
        from: [working.state],
        data: { state: "SUPERSEDED" },
      });
    }
    await deleteAnnouncementRow(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.announcement.deleted,
      entity: { type: "announcement", id },
      before: { id },
    });
  });
}
