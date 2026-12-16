import type { Prisma, TreasuryCategoryType } from "@ancla/db";
import {
  type AccountRow,
  type CategoryRow,
  type FundRow,
  findAccountRow,
  findCategoryRow,
  findFundRow,
  findGeneralFundRow,
} from "../../data";
import {
  GeneralFundMissingError,
  InvalidMovementReferenceError,
} from "../../domain";

/** An account that exists in the organization and still takes movements. */
export async function resolveAccount(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<AccountRow> {
  const account = await findAccountRow(tx, organizationId, id);
  if (!account || account.archivedAt) {
    throw new InvalidMovementReferenceError(
      "invalid_account",
      "The account does not exist or is archived",
    );
  }
  return account;
}

/** The fund asked for, or the general one when none is (D-69). */
export async function resolveFund(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string | null,
): Promise<FundRow> {
  if (id === null) {
    const general = await findGeneralFundRow(tx, organizationId);
    if (!general) throw new GeneralFundMissingError();
    return general;
  }
  const fund = await findFundRow(tx, organizationId, id);
  if (!fund || fund.archivedAt) {
    throw new InvalidMovementReferenceError(
      "invalid_fund",
      "The fund does not exist or is archived",
    );
  }
  return fund;
}

/** A category of the kind of the entry: income categories for incomes, expense ones for expenses. */
export async function resolveCategory(
  tx: Prisma.TransactionClient,
  organizationId: string,
  input: { id: string; type: TreasuryCategoryType },
): Promise<CategoryRow> {
  const category = await findCategoryRow(tx, organizationId, input.id);
  if (!category || category.archivedAt) {
    throw new InvalidMovementReferenceError(
      "invalid_category",
      "The category does not exist or is archived",
    );
  }
  if (category.type !== input.type) {
    throw new InvalidMovementReferenceError(
      "category_type_mismatch",
      "The category is not of the type of the movement",
    );
  }
  return category;
}
