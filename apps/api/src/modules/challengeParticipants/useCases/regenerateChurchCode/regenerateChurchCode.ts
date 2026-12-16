import { AUDIT_ACTIONS, type CrmChurchDto } from "@ancla/contracts";
import { db, Prisma } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import { findChurchById, listChurchRows, updateChurchRow } from "../../data";
import { generateChurchCode } from "../../domain";
import { toCrmChurchDto } from "../toCrmChurchDto";

const CODE_ATTEMPTS = 5;

/** Gives the church a new code (the old one stops working: use it when a code leaks). */
export async function regenerateChurchCode(
  ctx: AuthenticatedContext,
  id: string,
): Promise<CrmChurchDto> {
  if (!(await findChurchById(db, ctx.organizationId, id))) {
    throw new NotFoundError("The church was not found");
  }
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
    try {
      await updateChurchRow(db, id, { code: generateChurchCode() });
      break;
    } catch (error) {
      const taken =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";
      if (!taken || attempt === CODE_ATTEMPTS - 1) throw error;
    }
  }
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.challengeChurch.codeRegenerated,
    entity: { type: "challengeChurch", id },
  });
  const [row] = await listChurchRows(db, ctx.organizationId, [id]);
  if (!row) throw new NotFoundError("The church was not found");
  return toCrmChurchDto(row, row._count.participants);
}
