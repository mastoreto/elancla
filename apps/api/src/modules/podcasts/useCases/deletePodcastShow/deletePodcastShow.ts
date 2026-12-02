import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { getStorageEnv } from "../../../../core/storage";
import { countShowEpisodes, findShowRow, softDeleteShow } from "../../data";
import { ShowInUseError } from "../../domain";
import { toPodcastShowDto } from "../../mappers";

/**
 * Logical delete. A show that has any episode, live or still being edited, cannot go (409
 * `show_in_use`): the episode would be left pointing at nothing.
 */
export function deletePodcastShow(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;
  return withTransaction(db, async (tx) => {
    const current = await findShowRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The show was not found");
    if ((await countShowEpisodes(tx, ctx.organizationId, id)) > 0) {
      throw new ShowInUseError();
    }
    await softDeleteShow(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.podcastShow.deleted,
      entity: { type: "podcastShow", id },
      before: toPodcastShowDto(current, publicBaseUrl),
    });
  });
}
