import { getChurchRoutePath } from "@/lib/church";
import type { MovementsView } from "../../types";
import { FILTER_KEYS, MOVEMENTS_PAGE_ROWS } from "../parseMovementsView";

/** The address of a view: only what differs from the plain list is written down. */
export function buildMovementsHref(view: MovementsView): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = view.filters[key];
    if (value !== undefined && value !== "") params.set(key, value);
  }
  if (view.rows !== MOVEMENTS_PAGE_ROWS) params.set("rows", String(view.rows));
  if (view.detailId) params.set("detail", view.detailId);
  const query = params.toString();
  const path = getChurchRoutePath("movements");
  return query ? `${path}?${query}` : path;
}
