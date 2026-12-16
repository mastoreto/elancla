import {
  AUDIT_ACTIONS,
  type MovementDetailDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import { scopeOf } from "../../../../core/authz";
import type { AuthenticatedContext } from "../../../../core/context";
import { loadMovementDetail } from "../loadMovementDetail";
import { loadTreasuryClock } from "../loadTreasuryClock";

/**
 * One entry with its revisions, votes, files and linked entries. The comment of a confidential
 * designated offering is only sent to who holds `movements.confidentialNotes:view`, and each
 * time it is sent a row goes to the audit trail first (D-44).
 */
export async function getMovement(
  ctx: AuthenticatedContext,
  id: string,
): Promise<MovementDetailDto> {
  const clock = await loadTreasuryClock(db, ctx.organizationId);
  const mayReadNote =
    scopeOf(ctx.access, PERMISSIONS.movementConfidentialNotes.view) !== null;
  const detail = await loadMovementDetail(db, {
    organizationId: ctx.organizationId,
    id,
    clock,
    revealConfidentialNote: mayReadNote,
  });
  const noteWasSent =
    mayReadNote && detail.isConfidential && detail.designationNote !== null;
  if (noteWasSent) {
    // Strict write: when the trail cannot record the read, the note is not returned.
    await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.movement.confidentialNoteRead,
      entity: { type: "movement", id },
      metadata: { entityLabel: detail.code },
    });
  }
  return detail;
}
