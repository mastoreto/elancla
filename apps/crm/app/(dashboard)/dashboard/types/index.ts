import type { SummaryItemId } from "@ancla/contracts";
import type { ReactNode } from "react";

/** How much of the three-column grid an item takes. */
export type SummaryItemSize = "single" | "wide" | "full";

export interface SummaryItem {
  id: SummaryItemId;
  /** Name used by the controls of the editing mode. */
  label: string;
  size: SummaryItemSize;
  node: ReactNode;
}
