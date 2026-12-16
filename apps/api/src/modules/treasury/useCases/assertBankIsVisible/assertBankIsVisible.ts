import type { db, Prisma } from "@ancla/db";
import { findVisibleBankRow, type OrganizationTreasuryRow } from "../../data";
import { InvalidTreasuryReferenceError } from "../../domain";

/** A bank must be in the catalog of the church's country or one the church added. */
export async function assertBankIsVisible(
  client: Prisma.TransactionClient | typeof db,
  organization: Pick<OrganizationTreasuryRow, "id" | "country">,
  bankId: string | null,
): Promise<void> {
  if (bankId === null) return;
  const bank = await findVisibleBankRow(
    client,
    organization.id,
    organization.country,
    bankId,
  );
  if (!bank) {
    throw new InvalidTreasuryReferenceError(
      "invalid_bank",
      "The bank was not found",
    );
  }
}
