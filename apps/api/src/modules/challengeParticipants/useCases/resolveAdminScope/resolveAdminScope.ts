import type { AdminChurchDto, ChurchAdminRole } from "@ancla/contracts";
import { db } from "@ancla/db";
import { ForbiddenError } from "../../../../core/errors";
import { findAdminOf, listChurchRows } from "../../data";
import { NotAdminError } from "../../domain";

export interface AdminScope {
  role: ChurchAdminRole;
  /** The churches the administrator may look at (or the one asked for, when it is theirs). */
  churches: AdminChurchDto[];
  churchIds: string[];
}

/**
 * What a participant administers: a Challenge Admin sees every church of the organization, a
 * church admin only their own. Validated on the server on every call, never trusted from the UI.
 * `requestedChurchId` narrows to one church and fails when it is outside the scope.
 */
export async function resolveAdminScope(input: {
  organizationId: string;
  participantId: string;
  requestedChurchId?: string;
}): Promise<AdminScope> {
  const admin = await findAdminOf(db, input.participantId);
  if (!admin || admin.organizationId !== input.organizationId) {
    throw new NotAdminError();
  }
  const rows =
    admin.role === "CHALLENGE"
      ? await listChurchRows(db, input.organizationId)
      : await listChurchRows(
          db,
          input.organizationId,
          admin.churchId ? [admin.churchId] : [],
        );
  const inScope = input.requestedChurchId
    ? rows.filter((row) => row.id === input.requestedChurchId)
    : rows;
  if (input.requestedChurchId && inScope.length === 0) {
    throw new ForbiddenError("You do not administer that church");
  }
  return {
    role: admin.role === "CHALLENGE" ? "challenge" : "church",
    churches: inScope.map((row) => ({
      id: row.id,
      name: row.name,
      city: row.city,
      isHost: row.isHost,
    })),
    churchIds: inScope.map((row) => row.id),
  };
}
