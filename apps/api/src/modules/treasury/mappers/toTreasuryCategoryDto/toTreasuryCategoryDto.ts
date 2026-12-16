import type {
  TreasuryCategoryDto,
  TreasuryCategoryTypeValue,
} from "@ancla/contracts";
import type { TreasuryCategoryType } from "@ancla/db";
import type { CategoryRow } from "../../data";

const TYPE_TO_WIRE: Record<TreasuryCategoryType, TreasuryCategoryTypeValue> = {
  INCOME: "income",
  EXPENSE: "expense",
};

export const toCategoryTypeValue = (
  type: TreasuryCategoryType,
): TreasuryCategoryTypeValue => TYPE_TO_WIRE[type];

const TYPE_FROM_WIRE: Record<TreasuryCategoryTypeValue, TreasuryCategoryType> =
  {
    income: "INCOME",
    expense: "EXPENSE",
  };

export const toCategoryType = (
  type: TreasuryCategoryTypeValue,
): TreasuryCategoryType => TYPE_FROM_WIRE[type];

export function toTreasuryCategoryDto(row: CategoryRow): TreasuryCategoryDto {
  return {
    id: row.id,
    type: TYPE_TO_WIRE[row.type],
    name: row.name,
    code: row.code,
    sortOrder: row.sortOrder,
    version: row.version,
    archivedAt: row.archivedAt?.toISOString() ?? null,
  };
}
