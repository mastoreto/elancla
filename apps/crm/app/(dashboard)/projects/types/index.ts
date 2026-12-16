import type { Currency, ProjectStatus } from "@/lib/types";

export type ProjectSortKey = "name" | "budget" | "status" | "date";

export interface ProjectFilters {
  search: string;
  status: ProjectStatus | "all";
  ministry: string;
  sortBy: ProjectSortKey;
}

export type ProjectViewMode = "table" | "grid";

export type ProjectMovementType = "income" | "expense";

export type ProjectMovementReconciliation = "reconciled" | "pending" | "flagged";

/** A line of the project's own seed ledger; the real ledger is the treasury API (phase 2.5). */
export interface ProjectMovement {
  id: string;
  date: string;
  concept: string;
  type: ProjectMovementType;
  description: string;
  currency: Currency;
  amount: number;
  project?: string;
  reconciliation?: ProjectMovementReconciliation;
}
