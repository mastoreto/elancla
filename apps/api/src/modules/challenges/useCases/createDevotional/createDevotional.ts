import {
  AUDIT_ACTIONS,
  type CreateChallengeDevotionalBody,
  type CreateChallengeDevotionalResponse,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { createDraftRevision, nextRevisionNumber } from "../../../editorial";
import { findOrganizationSermonConfig } from "../../../sermons";
import {
  countEditionDevotionals,
  createDevotionalRow,
  findEditionRow,
} from "../../data";
import { buildDevotionalDraft } from "../../domain";

/**
 * Creates a devotional of an edition: the row and its first DRAFT (the title in the default
 * language and the next day), all or nothing, audited. The editor completes it.
 */
export function createDevotional(
  ctx: AuthenticatedContext,
  { editionId, title, kind }: CreateChallengeDevotionalBody,
): Promise<CreateChallengeDevotionalResponse> {
  return withTransaction(db, async (tx) => {
    const config = await findOrganizationSermonConfig(tx, ctx.organizationId);
    if (!config) throw new NotFoundError("The organization was not found");
    const edition = await findEditionRow(tx, ctx.organizationId, editionId);
    if (!edition) throw new NotFoundError("The edition was not found");

    const day =
      (await countEditionDevotionals(tx, ctx.organizationId, editionId)) + 1;
    const devotional = await createDevotionalRow(tx, {
      organizationId: ctx.organizationId,
      editionId,
    });
    const key = {
      organizationId: ctx.organizationId,
      contentType: "CHALLENGE_DEVOTIONAL",
      entityId: devotional.id,
    } as const;
    await createDraftRevision(tx, {
      key,
      number: await nextRevisionNumber(tx, key),
      authorId: ctx.user.id,
      snapshot: buildDevotionalDraft({
        locale: config.defaultLocale,
        title,
        day,
        kind,
      }) as unknown as Prisma.InputJsonObject,
    });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeDevotional.created,
      entity: { type: "challengeDevotional", id: devotional.id },
      after: { id: devotional.id, editionId, title, kind },
      metadata: { entityLabel: title },
    });
    return { id: devotional.id };
  });
}
