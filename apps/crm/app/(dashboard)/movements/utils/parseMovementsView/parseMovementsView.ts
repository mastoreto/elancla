import { movementListQuery } from "@ancla/contracts";
import { z } from "zod";
import type { MovementFilters, MovementsView } from "../../types";

export type SearchParams = Record<string, string | string[] | undefined>;

export const MOVEMENTS_PAGE_ROWS = 50;
export const MOVEMENTS_MAX_ROWS = 500;

export const FILTER_KEYS = [
  "from",
  "to",
  "kind",
  "accountId",
  "fundId",
  "categoryId",
  "currency",
  "minAmount",
  "maxAmount",
  "q",
  "status",
  "documentStatus",
] as const satisfies readonly (keyof MovementFilters)[];

const filterShapes = movementListQuery.shape;

function firstValue(value: string | string[] | undefined): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  return first === undefined || first === "" ? undefined : first;
}

function parseRows(value: string | undefined): number {
  const rows = Number(value);
  if (!Number.isInteger(rows) || rows < MOVEMENTS_PAGE_ROWS) return MOVEMENTS_PAGE_ROWS;
  return Math.min(rows, MOVEMENTS_MAX_ROWS);
}

/**
 * The view the address describes. A value the API would refuse (a typo in a shared link) is
 * dropped instead of breaking the page.
 */
export function parseMovementsView(params: SearchParams): MovementsView {
  const filters: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = firstValue(params[key]);
    if (value !== undefined && filterShapes[key].safeParse(value).success) filters[key] = value;
  }
  const detail = firstValue(params.detail);
  return {
    filters: filters as MovementFilters,
    rows: parseRows(firstValue(params.rows)),
    detailId: detail !== undefined && z.uuid().safeParse(detail).success ? detail : null,
  };
}
