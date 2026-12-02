import {
  AUDIT_ACTIONS,
  type PodcastShowDto,
  type UpdatePodcastShowBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { getStorageEnv } from "../../../../core/storage";
import { StaleVersionError } from "../../../blog";
import { findShowRow, replaceShowIfVersion } from "../../data";
import { toPodcastShowDto } from "../../mappers";
import { assertShowInput } from "../assertShowInput";

/** Replaces the fields, the translations and the hosts; `version` is the one the editor loaded. */
export function updatePodcastShow(
  ctx: AuthenticatedContext,
  id: string,
  { version, ...body }: UpdatePodcastShowBody,
): Promise<PodcastShowDto> {
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;
  return withTransaction(db, async (tx) => {
    const current = await findShowRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The show was not found");
    await assertShowInput(tx, ctx.organizationId, body, id);

    const applied = await replaceShowIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version },
      body,
    );
    if (!applied) throw new StaleVersionError();

    const updated = await findShowRow(tx, ctx.organizationId, id);
    if (!updated) throw new NotFoundError("The show was not found");
    const after = toPodcastShowDto(updated, publicBaseUrl);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.podcastShow.updated,
      entity: { type: "podcastShow", id },
      before: toPodcastShowDto(current, publicBaseUrl),
      after,
    });
    return after;
  });
}
