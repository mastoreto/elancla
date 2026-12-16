import type { db, FundKind, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export type FundRow = Prisma.FundGetPayload<object>;

/** General first, then by name: the order the selectors show. */
const KIND_ORDER: Record<FundKind, number> = {
  GENERAL: 0,
  MINISTRY: 1,
  PROJECT: 2,
};

export async function listFundRows(
  client: Client,
  organizationId: string,
  includeArchived: boolean,
): Promise<FundRow[]> {
  const rows = await client.fund.findMany({
    where: { organizationId, ...(includeArchived ? {} : { archivedAt: null }) },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return rows.sort(
    (left, right) => KIND_ORDER[left.kind] - KIND_ORDER[right.kind],
  );
}

export function findFundRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<FundRow | null> {
  return client.fund.findFirst({ where: { id, organizationId } });
}

export function findGeneralFundRow(
  client: Client,
  organizationId: string,
): Promise<FundRow | null> {
  return client.fund.findFirst({ where: { organizationId, kind: "GENERAL" } });
}

export function findMinistryFundRow(
  client: Client,
  organizationId: string,
  ministryId: string,
): Promise<FundRow | null> {
  return client.fund.findFirst({ where: { organizationId, ministryId } });
}

export async function isFundNameTaken(
  tx: Prisma.TransactionClient,
  organizationId: string,
  name: string,
  exceptId?: string,
): Promise<boolean> {
  const found = await tx.fund.findFirst({
    where: {
      organizationId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return found !== null;
}

export function createFundRow(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string;
    kind: FundKind;
    name: string;
    ministryId?: string;
  },
): Promise<FundRow> {
  return tx.fund.create({ data: input });
}

/** Lock by `version`: `false` means someone saved first. */
export async function updateFundNameIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  name: string,
): Promise<boolean> {
  const { count } = await tx.fund.updateMany({
    where,
    data: { name, version: { increment: 1 } },
  });
  return count > 0;
}

export async function setFundArchivedIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  archivedAt: Date | null,
): Promise<boolean> {
  const { count } = await tx.fund.updateMany({
    where,
    data: { archivedAt, version: { increment: 1 } },
  });
  return count > 0;
}

export async function findMinistryName(
  client: Client,
  organizationId: string,
  ministryId: string,
): Promise<string | null> {
  const ministry = await client.ministry.findFirst({
    where: { id: ministryId, organizationId },
    select: { name: true },
  });
  return ministry?.name ?? null;
}
