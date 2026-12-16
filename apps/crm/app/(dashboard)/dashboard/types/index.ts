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

export interface BalanceCard {
  id: string;
  label: string;
  value: string;
  detail: string;
  href: string;
  highlighted?: boolean;
}

/** The money of one fund in one currency (general fund or a ministry's). */
export interface FundBalance {
  id: string;
  name: string;
  currency: string;
  /** Written with the currency, two decimals. */
  value: string;
  overdrawn: boolean;
}

export interface RecentMovement {
  id: string;
  concept: string;
  note: string;
  kind: "income" | "expense";
  amount: string;
}

export interface PendingApproval {
  id: string;
  initials: string;
  title: string;
  owner: string;
  amount: string;
  tone: "rose" | "gold" | "green";
  /** The movement, opened in its detail panel. */
  href: string;
}
