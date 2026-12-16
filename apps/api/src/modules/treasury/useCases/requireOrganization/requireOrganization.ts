import type { db, Prisma } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import {
  findOrganizationTreasuryRow,
  type OrganizationTreasuryRow,
} from "../../data";

/** The organization of the request; a token for one that no longer exists finds nothing. */
export async function requireOrganization(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
): Promise<OrganizationTreasuryRow> {
  const organization = await findOrganizationTreasuryRow(
    client,
    organizationId,
  );
  if (!organization) throw new NotFoundError("The organization was not found");
  return organization;
}
