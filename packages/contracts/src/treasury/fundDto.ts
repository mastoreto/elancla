import { z } from "zod";
import {
  TREASURY_FUND_KINDS,
  TREASURY_NAME_MAX_LENGTH,
} from "./treasuryConstants";

export const fundDto = z.strictObject({
  id: z.uuid(),
  kind: z.enum(TREASURY_FUND_KINDS),
  name: z.string(),
  ministryId: z.uuid().nullable(),
  projectId: z.uuid().nullable(),
  version: z.number().int(),
  archivedAt: z.iso.datetime().nullable(),
});
export type FundDto = z.infer<typeof fundDto>;

export const fundListDto = z.strictObject({ items: z.array(fundDto) });
export type FundListDto = z.infer<typeof fundListDto>;

/**
 * Funds are created by the system: the general one and one per ministry. This only repairs a
 * missing one; a project fund arrives with the projects (phase 2.5), so `project` is not accepted.
 */
export const createFundBody = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("general") }),
  z.strictObject({ kind: z.literal("ministry"), ministryId: z.uuid() }),
]);
export type CreateFundBody = z.infer<typeof createFundBody>;

export const updateFundBody = z.strictObject({
  name: z.string().trim().min(1).max(TREASURY_NAME_MAX_LENGTH),
  version: z.number().int().min(1),
});
export type UpdateFundBody = z.infer<typeof updateFundBody>;
