import { z } from "zod";
import { pageQuerySchema } from "../common";
import { currencyCodeSchema, moneyAmountSchema } from "./moneyAmount";
import {
  MOVEMENT_DOCUMENT_STATUSES,
  MOVEMENT_KINDS,
  MOVEMENT_SEARCH_MAX_LENGTH,
  MOVEMENT_STATUSES,
} from "./movementConstants";
import { movementDto } from "./movementDto";

/** Filters of `GET /treasury/movements`; the order is always the operation date, newest first. */
export const movementListQuery = z.strictObject({
  /** Operation date range, both ends included. */
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  kind: z.enum(MOVEMENT_KINDS).optional(),
  accountId: z.uuid().optional(),
  fundId: z.uuid().optional(),
  categoryId: z.uuid().optional(),
  currency: currencyCodeSchema.optional(),
  minAmount: moneyAmountSchema.optional(),
  maxAmount: moneyAmountSchema.optional(),
  /** Searches concept, description, counterparty, document and payment reference. */
  q: z.string().trim().min(1).max(MOVEMENT_SEARCH_MAX_LENGTH).optional(),
  status: z.enum(MOVEMENT_STATUSES).optional(),
  documentStatus: z.enum(MOVEMENT_DOCUMENT_STATUSES).optional(),
  /** Opaque: the `nextCursor` of the previous page. */
  cursor: z.string().min(1).max(200).optional(),
  limit: pageQuerySchema.shape.limit,
});
export type MovementListQuery = z.infer<typeof movementListQuery>;

/** What the filtered set earned and spent per currency (counted entries only; transfers are neutral). */
export const movementTotalsDto = z.strictObject({
  currency: z.string(),
  income: z.string(),
  expense: z.string(),
  net: z.string(),
});
export type MovementTotalsDto = z.infer<typeof movementTotalsDto>;

export const movementListDto = z.strictObject({
  items: z.array(movementDto),
  nextCursor: z.string().nullable(),
  totals: z.array(movementTotalsDto),
});
export type MovementListDto = z.infer<typeof movementListDto>;
