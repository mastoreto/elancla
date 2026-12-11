import {
  AUDIT_ACTIONS,
  type ChallengeEditionDto,
  type ExtendChallengeEditionBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { NotFoundError } from "../../../../core/errors";
import { StaleVersionError } from "../../../blog";
import { extendEditionIfVersion, findEditionRow } from "../../data";
import { EditionEndNotLaterError, fromCalendarDate } from "../../domain";
import { toChallengeEditionDto } from "../../mappers";
import { churchToday } from "../churchToday";

/**
 * Moves the end of an edition later (422 `end_not_later` otherwise); `version` is the one the
 * editor loaded (409 when stale). Audited.
 */
export function extendEdition(
  ctx: AuthenticatedContext,
  id: string,
  { endsOn, version }: ExtendChallengeEditionBody,
  now: Date = new Date(),
): Promise<ChallengeEditionDto> {
  return withTransaction(db, async (tx) => {
    const current = await findEditionRow(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The edition was not found");
    const today = await churchToday(tx, ctx.organizationId, now);
    const before = toChallengeEditionDto(current, today);
    if (endsOn <= before.endsOn)
      throw new EditionEndNotLaterError(before.endsOn);
    const applied = await extendEditionIfVersion(
      tx,
      { id, organizationId: ctx.organizationId, version },
      fromCalendarDate(endsOn),
    );
    if (!applied) throw new StaleVersionError();
    const updated = await findEditionRow(tx, ctx.organizationId, id);
    if (!updated) throw new NotFoundError("The edition was not found");
    const after = toChallengeEditionDto(updated, today);
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeEdition.extended,
      entity: { type: "challengeEdition", id },
      before,
      after,
      metadata: { entityLabel: String(updated.year) },
    });
    return after;
  });
}
