import type { DownloadLinkDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { issueDownload } from "../../../media";
import { findAttachmentRow } from "../../data";

/**
 * A one-minute link to a file of a movement. The media module checks the voucher permission and
 * writes the audit row before it signs the link.
 */
export async function issueMovementAttachmentDownload(
  ctx: AuthenticatedContext,
  ids: { movementId: string; attachmentId: string },
): Promise<DownloadLinkDto> {
  const attachment = await findAttachmentRow(db, {
    organizationId: ctx.organizationId,
    movementId: ids.movementId,
    id: ids.attachmentId,
  });
  if (!attachment) throw new NotFoundError("The file was not found");
  return issueDownload(ctx, attachment.mediaFileId);
}
