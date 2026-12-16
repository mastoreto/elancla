import {
  AUDIT_ACTIONS,
  type CrmChurchDto,
  type UpdateCrmChurchBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError, UnprocessableError } from "../../../../core/errors";
import { findChurchById, listChurchRows, updateChurchRow } from "../../data";
import { readFairPlayMessages } from "../../domain";
import { toCrmChurchDto } from "../toCrmChurchDto";
import { applyFairPlay } from "../updateFairPlaySettings";

/** Edits a church from the CRM: its name, whether it is hidden, and its fair-play notice. */
export async function updateCrmChurch(
  ctx: AuthenticatedContext,
  id: string,
  body: UpdateCrmChurchBody,
): Promise<CrmChurchDto> {
  const church = await findChurchById(db, ctx.organizationId, id);
  if (!church) throw new NotFoundError("The church was not found");
  if (church.isHost && body.status === "hidden") {
    throw new UnprocessableError("The host church cannot be hidden");
  }
  const source = auditSourceFrom(ctx, ctx.organizationId);
  if (body.name !== undefined || body.status !== undefined) {
    await updateChurchRow(db, id, {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.status !== undefined
        ? { status: body.status === "active" ? "ACTIVE" : "HIDDEN" }
        : {}),
    });
    await writeAudit(db, source, {
      action: AUDIT_ACTIONS.challengeChurch.updated,
      entity: { type: "challengeChurch", id },
      metadata: { name: body.name ?? null, status: body.status ?? null },
    });
  }
  if (body.fairPlay) {
    await applyFairPlay(
      id,
      body.fairPlay.enabled,
      readFairPlayMessages(body.fairPlay.messages),
      source,
    );
  }
  const [row] = await listChurchRows(db, ctx.organizationId, [id]);
  if (!row) throw new NotFoundError("The church was not found");
  return toCrmChurchDto(row, row._count.participants);
}
