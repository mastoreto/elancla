"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { MovementFilters, MovementsView } from "../../types";
import { buildMovementsHref, MOVEMENTS_PAGE_ROWS } from "../../utils";

const ROWS_PER_STEP = 50;

interface MovementsNavigation {
  /** True while the server loads the next view. */
  pending: boolean;
  /** Changes some filters; the list goes back to its first rows and the panel closes. */
  setFilters: (changes: Partial<Record<keyof MovementFilters, string | undefined>>) => void;
  clearFilters: () => void;
  showMore: () => void;
  openDetail: (id: string) => void;
  closeDetail: () => void;
}

/** The screen's state lives in its address: every change is a navigation the server answers. */
export function useMovementsNavigation(view: MovementsView): MovementsNavigation {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const go = (next: MovementsView): void =>
    startTransition(() => router.push(buildMovementsHref(next), { scroll: false }));

  return {
    pending,
    setFilters: (changes) =>
      go({
        filters: { ...view.filters, ...changes } as MovementFilters,
        rows: MOVEMENTS_PAGE_ROWS,
        detailId: null,
      }),
    clearFilters: () => go({ filters: {}, rows: MOVEMENTS_PAGE_ROWS, detailId: null }),
    showMore: () => go({ ...view, rows: view.rows + ROWS_PER_STEP }),
    openDetail: (id) => go({ ...view, detailId: id }),
    closeDetail: () => go({ ...view, detailId: null }),
  };
}
