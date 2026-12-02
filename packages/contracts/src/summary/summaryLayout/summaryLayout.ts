import { z } from "zod";
import { SUMMARY_WIDGET_KEYS } from "../summaryWidgets";

/** Everything a person can place on the summary: the role cards plus the quick actions. */
export const SUMMARY_ITEM_IDS = [
  ...SUMMARY_WIDGET_KEYS,
  "quickActions",
] as const;
export type SummaryItemId = (typeof SUMMARY_ITEM_IDS)[number];

export const summaryItemIdList = z
  .array(z.enum(SUMMARY_ITEM_IDS))
  .refine((ids) => new Set(ids).size === ids.length, "Repeated summary item");

/** How one person arranged their summary. Empty lists mean the default arrangement. */
export const summaryLayoutBody = z.strictObject({
  order: summaryItemIdList,
  /** Items that keep their position while the others are moved. */
  locked: summaryItemIdList,
  /** Items the person took off their summary. */
  hidden: summaryItemIdList.default([]),
});

/** What is stored may name items that no longer exist, so reading it does not narrow the ids. */
export const summaryLayoutDto = z.strictObject({
  order: z.array(z.string()),
  locked: z.array(z.string()),
  hidden: z.array(z.string()).default([]),
});

export type SummaryLayoutBody = z.infer<typeof summaryLayoutBody>;
export type SummaryLayoutDto = z.infer<typeof summaryLayoutDto>;
