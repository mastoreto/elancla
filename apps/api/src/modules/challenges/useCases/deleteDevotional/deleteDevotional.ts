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
import { deleteDevotionalRow, findDevotionalRow } from "../../data";
import { DevotionalLiveError } from "../../domain";

/**
 * Deletes a devotional that is not live (a published or paused one is refused, 409
 * `devotional_live`). A draft left behind is retired (`SUPERSEDED`); the history is kept.
 */
export function deleteDevotional(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  return withTransaction(db, async (tx) => {
    const current = await findDevotionalRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The devotional was not found");
    const key = {
      organizationId: ctx.organizationId,
      contentType: "CHALLENGE_DEVOTIONAL",
      entityId: id,
    } as const;
    if (await findLiveRevision(tx, key)) throw new DevotionalLiveError();
    const working = await findWorkingRevision(tx, key);
    if (working) {
      await changeRevision(tx, {
        organizationId: ctx.organizationId,
        id: working.id,
        from: [working.state],
        data: { state: "SUPERSEDED" },
      });
    }
    await deleteDevotionalRow(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeDevotional.deleted,
      entity: { type: "challengeDevotional", id },
      before: { id, editionId: current.editionId },
    });
  });
}
