import { AUDIT_ACTIONS, MOVEMENT_MAX_ATTACHMENTS } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import {
  countAttachments,
  createAttachmentRow,
  findAttachableMediaFile,
} from "../../data";
import {
  AttachmentLimitError,
  InvalidMovementReferenceError,
} from "../../domain";

/**
 * Backs a movement with files the user already uploaded and finalized (purpose `voucherDocument`).
 * A file backs one movement only and only its uploader may attach it.
 */
export async function linkAttachments(
  tx: Prisma.TransactionClient,
  ctx: AuthenticatedContext,
  movement: { id: string; code: string },
  mediaFileIds: readonly string[],
): Promise<void> {
  if (mediaFileIds.length === 0) return;
  const unique = [...new Set(mediaFileIds)];
  const existing = await countAttachments(tx, movement.id);
  if (existing + unique.length > MOVEMENT_MAX_ATTACHMENTS) {
    throw new AttachmentLimitError(MOVEMENT_MAX_ATTACHMENTS);
  }
  for (const mediaFileId of unique) {
    const file = await findAttachableMediaFile(tx, {
      organizationId: ctx.organizationId,
      id: mediaFileId,
      uploadedById: ctx.user.id,
    });
    if (!file || file.attached) {
      throw new InvalidMovementReferenceError(
        "invalid_attachment",
        "The file does not exist, is not finished uploading or already backs a movement",
      );
    }
    await createAttachmentRow(tx, {
      movementId: movement.id,
      mediaFileId,
      createdById: ctx.user.id,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.movement.attachmentAdded,
      entity: { type: "movement", id: movement.id },
      metadata: { entityLabel: movement.code, mediaFileId },
    });
  }
}
