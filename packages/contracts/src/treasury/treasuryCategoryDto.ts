import { z } from "zod";
import {
  TREASURY_CATEGORY_CODE_MAX_LENGTH,
  TREASURY_CATEGORY_TYPES,
  TREASURY_NAME_MAX_LENGTH,
} from "./treasuryConstants";

export const treasuryCategoryDto = z.strictObject({
  id: z.uuid(),
  type: z.enum(TREASURY_CATEGORY_TYPES),
  name: z.string(),
  code: z.string().nullable(),
  sortOrder: z.number().int(),
  version: z.number().int(),
  archivedAt: z.iso.datetime().nullable(),
});
export type TreasuryCategoryDto = z.infer<typeof treasuryCategoryDto>;

export const treasuryCategoryListDto = z.strictObject({
  items: z.array(treasuryCategoryDto),
});
export type TreasuryCategoryListDto = z.infer<typeof treasuryCategoryListDto>;

const nameSchema = z.string().trim().min(1).max(TREASURY_NAME_MAX_LENGTH);
const codeSchema = z
  .string()
  .trim()
  .max(TREASURY_CATEGORY_CODE_MAX_LENGTH)
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .default(null);

/** The new category goes last of its type. */
export const createTreasuryCategoryBody = z.strictObject({
  type: z.enum(TREASURY_CATEGORY_TYPES),
  name: nameSchema,
  code: codeSchema,
});
export type CreateTreasuryCategoryBody = z.infer<
  typeof createTreasuryCategoryBody
>;

/** PATCH body: the type is fixed (movements of one type use it); `version` is the one read. */
export const updateTreasuryCategoryBody = z.strictObject({
  name: nameSchema,
  code: codeSchema,
  version: z.number().int().min(1),
});
export type UpdateTreasuryCategoryBody = z.infer<
  typeof updateTreasuryCategoryBody
>;

/** The active categories of one type, in the order they should show (400 `invalid_order` if it differs). */
export const reorderTreasuryCategoriesBody = z.strictObject({
  type: z.enum(TREASURY_CATEGORY_TYPES),
  ids: z.array(z.uuid()).min(1),
});
export type ReorderTreasuryCategoriesBody = z.infer<
  typeof reorderTreasuryCategoriesBody
>;
