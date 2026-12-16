import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { toTreasuryLegalDto } from "../../mappers";
import { loadTreasuryClock, type TreasuryClock } from "../loadTreasuryClock";
import { requireOrganization } from "../requireOrganization";

/** What every printed document of the treasury opens with (D-69, D-17). */
export interface PrintableContext {
  clock: TreasuryClock;
  header: {
    issuedAt: string;
    issueDate: string;
    issuedByName: string | null;
    issuer: ReturnType<typeof toTreasuryLegalDto>;
  };
}

export async function loadPrintableContext(
  ctx: AuthenticatedContext,
): Promise<PrintableContext> {
  const [clock, organization] = await Promise.all([
    loadTreasuryClock(db, ctx.organizationId),
    requireOrganization(db, ctx.organizationId),
  ]);
  return {
    clock,
    header: {
      issuedAt: new Date().toISOString(),
      issueDate: clock.today,
      issuedByName: ctx.user.name,
      issuer: toTreasuryLegalDto(organization),
    },
  };
}
