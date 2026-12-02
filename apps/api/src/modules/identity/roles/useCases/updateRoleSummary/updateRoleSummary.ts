import {
  AUDIT_ACTIONS,
  type RoleDto,
  type RoleSummaryBody,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../../core/audit";
import { lockRole } from "../../../../../core/authz";
import type { AuthenticatedContext } from "../../../../../core/context";
import { withTransaction } from "../../../../../core/db";
import { NotFoundError } from "../../../../../core/errors";
import { findRoleRowIn, updateRoleSummaryRow } from "../../data";
import { toRoleDto } from "../../mappers";
import { assertCanManageRoles } from "../../policies";

interface UpdateRoleSummaryInput {
  ctx: AuthenticatedContext;
  id: string;
  body: RoleSummaryBody;
}

/**
 * Only the summary of a role. Cards never grant access, so unlike the grid this is allowed on the
 * admin role and on a role the caller holds.
 */
export async function updateRoleSummary({
  ctx,
  id,
  body,
}: UpdateRoleSummaryInput): Promise<RoleDto> {
  assertCanManageRoles(ctx.access);
  return withTransaction(db, async (tx) => {
    await lockRole(tx, id);
    const current = await findRoleRowIn(tx, ctx.organizationId, id);
    if (!current) throw new NotFoundError("The role was not found");

    await updateRoleSummaryRow(tx, ctx.organizationId, id, body);
    const updated = toRoleDto({ ...current, ...body });
    await writeAudit(tx, auditSourceFrom(ctx, ctx.organizationId), {
      action: AUDIT_ACTIONS.role.updated,
      entity: { type: "role", id },
      before: toRoleDto(current),
      after: updated,
      metadata: { entityLabel: updated.name },
    });
    return updated;
  });
}
