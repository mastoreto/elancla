import {
  AUDIT_ACTIONS,
  type PodcastShowDto,
  type UpsertPodcastShowBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { getStorageEnv } from "../../../../core/storage";
import { createShowRow } from "../../data";
import { toPodcastShowDto } from "../../mappers";
import { assertShowInput } from "../assertShowInput";

export function createPodcastShow(
  ctx: AuthenticatedContext,
  body: UpsertPodcastShowBody,
): Promise<PodcastShowDto> {
  const publicBaseUrl = getStorageEnv().MEDIA_PUBLIC_BASE_URL;
  return withTransaction(db, async (tx) => {
    await assertShowInput(tx, ctx.organizationId, body);
    const created = toPodcastShowDto(
      await createShowRow(tx, ctx.organizationId, body),
      publicBaseUrl,
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.podcastShow.created,
      entity: { type: "podcastShow", id: created.id },
      after: created,
    });
    return created;
  });
}
