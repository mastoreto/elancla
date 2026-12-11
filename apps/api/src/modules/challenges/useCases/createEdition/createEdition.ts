import {
  AUDIT_ACTIONS,
  type ChallengeEditionDto,
  type CreateChallengeEditionBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { createEditionRow } from "../../data";
import { toChallengeEditionDto, toEditionFields } from "../../mappers";
import { assertEditionInput } from "../assertEditionInput";
import { churchToday } from "../churchToday";

/** Creates an edition (inactive: activating it is a separate, `publish` action). */
export function createEdition(
  ctx: AuthenticatedContext,
  body: CreateChallengeEditionBody,
): Promise<ChallengeEditionDto> {
  return withTransaction(db, async (tx) => {
    await assertEditionInput(tx, ctx.organizationId, body);
    const row = await createEditionRow(
      tx,
      ctx.organizationId,
      toEditionFields(body),
    );
    const created = toChallengeEditionDto(
      row,
      await churchToday(tx, ctx.organizationId),
    );
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.challengeEdition.created,
      entity: { type: "challengeEdition", id: row.id },
      after: created,
      metadata: { entityLabel: String(row.year) },
    });
    return created;
  });
}
