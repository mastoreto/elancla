import type { db, Prisma, TreasuryCategoryType } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export type CategoryRow = Prisma.TreasuryCategoryGetPayload<object>;

export function listCategoryRows(
  client: Client,
  organizationId: string,
  includeArchived: boolean,
): Promise<CategoryRow[]> {
  return client.treasuryCategory.findMany({
    where: { organizationId, ...(includeArchived ? {} : { archivedAt: null }) },
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
}

export function listActiveCategoryRows(
  tx: Prisma.TransactionClient,
  organizationId: string,
  type: TreasuryCategoryType,
): Promise<CategoryRow[]> {
  return tx.treasuryCategory.findMany({
    where: { organizationId, type, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

export function findCategoryRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<CategoryRow | null> {
  return client.treasuryCategory.findFirst({ where: { id, organizationId } });
}

export async function isCategoryNameTaken(
  tx: Prisma.TransactionClient,
  organizationId: string,
  type: TreasuryCategoryType,
  name: string,
  exceptId?: string,
): Promise<boolean> {
  const found = await tx.treasuryCategory.findFirst({
    where: {
      organizationId,
      type,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return found !== null;
}

/** The next free `sortOrder` of the type: new categories go last, archived ones included. */
export async function nextCategorySortOrder(
  tx: Prisma.TransactionClient,
  organizationId: string,
  type: TreasuryCategoryType,
): Promise<number> {
  const { _max } = await tx.treasuryCategory.aggregate({
    where: { organizationId, type },
    _max: { sortOrder: true },
  });
  return (_max.sortOrder ?? -1) + 1;
}

export function createCategoryRow(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string;
    type: TreasuryCategoryType;
    name: string;
    code: string | null;
    sortOrder: number;
    createdById: string;
  },
): Promise<CategoryRow> {
  return tx.treasuryCategory.create({ data: input });
}

/** Lock by `version`: `false` means someone saved first. */
export async function updateCategoryIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  values: { name: string; code: string | null },
): Promise<boolean> {
  const { count } = await tx.treasuryCategory.updateMany({
    where,
    data: { ...values, version: { increment: 1 } },
  });
  return count > 0;
}

export async function setCategoryArchivedIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  archivedAt: Date | null,
): Promise<boolean> {
  const { count } = await tx.treasuryCategory.updateMany({
    where,
    data: { archivedAt, version: { increment: 1 } },
  });
  return count > 0;
}

export async function setCategorySortOrder(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
  sortOrder: number,
): Promise<void> {
  await tx.treasuryCategory.updateMany({
    where: { id, organizationId },
    data: { sortOrder },
  });
}
