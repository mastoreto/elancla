import type { AdminMembersDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listAdminRows } from "../../data";
import { memberLabel } from "../../domain";
import { resolveAdminScope } from "../resolveAdminScope";

/**
 * The administrators the caller can manage: a Challenge Admin sees everyone, a church admin only
 * the administrators of their church.
 */
export async function listChallengeAdmins(input: {
  organizationId: string;
  participantId: string;
}): Promise<AdminMembersDto> {
  const scope = await resolveAdminScope(input);
  const rows = await listAdminRows(db, {
    organizationId: input.organizationId,
    ...(scope.role === "challenge"
      ? {}
      : { role: "CHURCH", churchId: { in: scope.churchIds } }),
  });
  return {
    items: rows.map((row) => ({
      participantId: row.participantId,
      name: memberLabel(row.participant),
      role:
        row.role === "CHALLENGE" ? ("challenge" as const) : ("church" as const),
      churchName: row.church?.name ?? null,
    })),
  };
}
