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
import {
  deleteEpisodeLinks,
  deleteEpisodeRow,
  findEpisodeLinks,
  findEpisodeRow,
} from "../../data";
import { EpisodeLiveError } from "../../domain";

/**
 * Deletes an episode that is not live. One with a live revision (published or paused) is already
 * known to the public site, so it is refused (409 `episode_live`). A draft left behind is retired
 * (`SUPERSEDED`), so it never reaches the inbox of a row that no longer exists; the history is
 * not deleted. Its links go too, which frees the YouTube video to be linked again.
 */
export function deletePodcastEpisode(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  return withTransaction(db, async (tx) => {
    const current = await findEpisodeRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The episode was not found");
    const key = {
      organizationId: ctx.organizationId,
      contentType: "PODCAST_EPISODE",
      entityId: id,
    } as const;
    if (await findLiveRevision(tx, key)) throw new EpisodeLiveError();

    const working = await findWorkingRevision(tx, key);
    if (working) {
      await changeRevision(tx, {
        organizationId: ctx.organizationId,
        id: working.id,
        from: [working.state],
        data: { state: "SUPERSEDED" },
      });
    }
    const links = await findEpisodeLinks(tx, ctx.organizationId, id);
    await deleteEpisodeLinks(tx, ctx.organizationId, id);
    await deleteEpisodeRow(tx, ctx.organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.podcastEpisode.deleted,
      entity: { type: "podcastEpisode", id },
      before: {
        id,
        showId: current.showId,
        links: links.map(({ platform, url }) => ({ platform, url })),
      },
    });
  });
}
