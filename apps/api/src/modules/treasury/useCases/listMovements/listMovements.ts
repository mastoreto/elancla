import type { MovementListDto, MovementListQuery } from "@ancla/contracts";
import { db } from "@ancla/db";
import {
  buildMovementWhere,
  listMovementRows,
  sumIncomeAndExpense,
} from "../../data";
import { decodeMovementCursor, encodeMovementCursor } from "../../domain";
import { toDay, toMovementDto } from "../../mappers";
import { loadTreasuryClock } from "../loadTreasuryClock";
import { summarizeTotals } from "./summarizeTotals";

/** The ledger newest operation date first, with the income and expense of the whole filtered set. */
export async function listMovements(
  organizationId: string,
  query: MovementListQuery,
): Promise<MovementListDto> {
  const { cursor, limit, ...filters } = query;
  const clock = await loadTreasuryClock(db, organizationId);
  const where = buildMovementWhere(organizationId, filters);
  const [rows, totals] = await Promise.all([
    listMovementRows(db, {
      where,
      cursor: cursor ? decodeMovementCursor(cursor) : null,
      limit,
    }),
    sumIncomeAndExpense(db, where, clock.today),
  ]);

  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page.map((row) => toMovementDto(row, clock.today)),
    nextCursor:
      rows.length > limit && last
        ? encodeMovementCursor({
            operationDate: toDay(last.operationDate),
            id: last.id,
          })
        : null,
    totals: summarizeTotals(totals),
  };
}
