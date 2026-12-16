import type { MovementListQuery } from "@ancla/contracts";
import type { Prisma } from "@ancla/db";
import { toKind, toStatusFilter } from "./movementWireFilters";

const toDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/** Cursor of the date-descending order: strictly after the last entry seen. */
export function afterCursor(cursor: {
  operationDate: string;
  id: string;
}): Prisma.MovementWhereInput {
  const date = toDate(cursor.operationDate);
  return {
    OR: [
      { operationDate: { lt: date } },
      { operationDate: date, id: { lt: cursor.id } },
    ],
  };
}

/** The whitelist of filters of the list (never a `where` built by the client). */
export function buildMovementWhere(
  organizationId: string,
  query: Omit<MovementListQuery, "cursor" | "limit">,
): Prisma.MovementWhereInput {
  const and: Prisma.MovementWhereInput[] = [];
  if (query.status) and.push(toStatusFilter(query.status));
  if (query.q) {
    and.push({
      OR: [
        { code: { contains: query.q, mode: "insensitive" } },
        { concept: { contains: query.q, mode: "insensitive" } },
        { description: { contains: query.q, mode: "insensitive" } },
        { counterpartyName: { contains: query.q, mode: "insensitive" } },
        { documentNumber: { contains: query.q, mode: "insensitive" } },
        { paymentReference: { contains: query.q, mode: "insensitive" } },
      ],
    });
  }
  return {
    organizationId,
    ...(query.kind ? { kind: toKind(query.kind) } : {}),
    ...(query.accountId ? { accountId: query.accountId } : {}),
    ...(query.fundId ? { fundId: query.fundId } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.currency ? { currency: query.currency } : {}),
    ...(query.documentStatus
      ? {
          documentStatus:
            query.documentStatus === "pending" ? "PENDING" : "PRESENTED",
        }
      : {}),
    ...(query.from || query.to
      ? {
          operationDate: {
            ...(query.from ? { gte: toDate(query.from) } : {}),
            ...(query.to ? { lte: toDate(query.to) } : {}),
          },
        }
      : {}),
    ...(query.minAmount || query.maxAmount
      ? {
          amount: {
            ...(query.minAmount ? { gte: query.minAmount } : {}),
            ...(query.maxAmount ? { lte: query.maxAmount } : {}),
          },
        }
      : {}),
    ...(and.length > 0 ? { AND: and } : {}),
  };
}
