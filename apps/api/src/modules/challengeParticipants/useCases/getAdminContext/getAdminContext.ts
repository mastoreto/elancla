import type { AdminContextDto } from "@ancla/contracts";
import { resolveAdminScope } from "../resolveAdminScope";

/** What the participant administers, for the "Administrar" screen to open (or not). */
export async function getAdminContext(input: {
  organizationId: string;
  participantId: string;
}): Promise<AdminContextDto> {
  const scope = await resolveAdminScope(input);
  return { role: scope.role, churches: scope.churches };
}
