import {
  AUDIT_ACTIONS,
  type ChallengeEditionListDto,
  type SetActiveChallengeEditionBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { isUniqueViolation } from "../../../editorial";
import {
  activateEdition,
  deactivateEditions,
  findActiveEditionRow,
  findEditionRow,
} from "../../data";
import { ActiveEditionConflictError } from "../../domain";
import { listEditions } from "../listEditions";

/**
 * Makes `editionId` the edition the challenge site shows (D-61), or none with `null`. The previous
 * active one is cleared in the same transaction; two activations racing end in a 409 thanks to the
 * partial unique index.
 */
export async function setActiveEdition(
  ctx: AuthenticatedContext,
  { editionId }: SetActiveChallengeEditionBody,
): Promise<ChallengeEditionListDto> {
  try {
    await withTransaction(db, async (tx) => {
      const audit = auditSourceFrom(ctx, ctx.organizationId);
      const previous = await findActiveEditionRow(tx, ctx.organizationId);
      if (previous?.id === editionId) return;
      const next = editionId
        ? await findEditionRow(tx, ctx.organizationId, editionId)
        : null;
      if (editionId && !next) {
        throw new NotFoundError("The edition was not found");
      }
      await deactivateEditions(tx, ctx.organizationId);
      if (previous) {
        await writeAudit(tx, audit, {
          action: AUDIT_ACTIONS.challengeEdition.deactivated,
          entity: { type: "challengeEdition", id: previous.id },
          metadata: { entityLabel: String(previous.year) },
        });
      }
      if (!next) return;
      await activateEdition(tx, ctx.organizationId, next.id);
      await writeAudit(tx, audit, {
        action: AUDIT_ACTIONS.challengeEdition.activated,
        entity: { type: "challengeEdition", id: next.id },
        metadata: { entityLabel: String(next.year) },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ActiveEditionConflictError();
    throw error;
  }
  return listEditions(ctx.organizationId);
}
