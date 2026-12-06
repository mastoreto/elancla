import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import {
  blogPostVisibleTo,
  changeRevision,
  findLiveRevision,
  findWorkingRevision,
} from "../../../editorial";
import { deletePostRow, findPostRow } from "../../data";
import { PostLiveError } from "../../domain";

/**
 * Deletes a post that never reached the public site. One with a live revision (published or
 * paused) already has a public URL, so it is refused (409 `post_live`): pause it instead. A
 * user who does not see every post may only delete the ones they created; any other is a 404,
 * as it is for the list. A draft left behind is retired (`SUPERSEDED`), so it never reaches the
 * review inbox; the revisions stay as history.
 */
export function deletePost(
  ctx: AuthenticatedContext,
  id: string,
): Promise<void> {
  const { organizationId, access, user } = ctx;
  return withTransaction(db, async (tx) => {
    const visible =
      (await findPostRow(tx, organizationId, id)) !== null &&
      (await blogPostVisibleTo(tx, organizationId, id, access, user.id));
    if (!visible) throw new NotFoundError("The post was not found");
    const key = {
      organizationId,
      contentType: "BLOG_POST",
      entityId: id,
    } as const;
    if (await findLiveRevision(tx, key)) throw new PostLiveError();

    const working = await findWorkingRevision(tx, key);
    if (working) {
      await changeRevision(tx, {
        organizationId,
        id: working.id,
        from: [working.state],
        data: { state: "SUPERSEDED" },
      });
    }
    await deletePostRow(tx, organizationId, id);
    await writeAudit(tx, auditSourceFrom(ctx, organizationId), {
      action: AUDIT_ACTIONS.post.deleted,
      entity: { type: "post", id },
      before: { id },
    });
  });
}
