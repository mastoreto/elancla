import type { Permission } from "@ancla/contracts";
import { PERMISSIONS } from "@ancla/contracts";
import { churchToDashboardRouteMap } from "@/lib/church";
import {
  ANNOUNCEMENT_NEW_ROUTE_PERMISSIONS,
  CALENDAR_EDIT_ROUTE_PERMISSIONS,
  CHALLENGE_EDITION_NEW_ROUTE_PERMISSIONS,
  CHALLENGE_PARTICIPANTS_ROUTE_PERMISSIONS,
  MINISTRY_CONFIG_ROUTE_PERMISSIONS,
  PAGES_ROUTE_PERMISSIONS,
  PEOPLE_ROUTE_PERMISSIONS,
  PODCAST_SHOWS_ROUTE_PERMISSIONS,
  ROUTE_PERMISSIONS,
  SERMON_SERIES_ROUTE_PERMISSIONS,
  VISIT_ROUTE_PERMISSIONS,
} from "../routePermissions";

export interface RouteRule {
  /** Internal pathname prefix; a `*` segment matches any one segment (`/settings/roles/*\/edit`). */
  path: string;
  /** Any one of these opens the route; an empty list means every signed-in user. */
  requires: readonly Permission[];
  /** Admin-only on top of the permissions (role management). */
  adminOnly?: boolean;
}

const SECTION_RULES: RouteRule[] = Object.entries(ROUTE_PERMISSIONS)
  // Settings has finer rules below: its page serves "Mi cuenta" to everyone.
  .filter(([route]) => route !== "settings")
  .map(([route, requires]) => ({
    path: `/${churchToDashboardRouteMap[route as keyof typeof churchToDashboardRouteMap]}`,
    requires,
  }));

/**
 * Every dashboard route and who may open it, by internal pathname. A route that matches no rule is
 * denied (fail closed), so a new section must be added here. The sidebar reads `ROUTE_PERMISSIONS`.
 */
export const ROUTE_RULES: readonly RouteRule[] = [
  ...SECTION_RULES,
  // The longest prefix wins, so people profiles, pages and the visit page do not fall back to `site:view`.
  { path: "/website/people", requires: PEOPLE_ROUTE_PERMISSIONS },
  { path: "/website/pages", requires: PAGES_ROUTE_PERMISSIONS },
  { path: "/website/visit", requires: VISIT_ROUTE_PERMISSIONS },
  // The ministry settings need the edit permission (and the all scope, which the pages check).
  { path: "/ministries/landing", requires: MINISTRY_CONFIG_ROUTE_PERMISSIONS },
  { path: "/ministries/categories", requires: MINISTRY_CONFIG_ROUTE_PERMISSIONS },
  // The series editor needs the edit permission; the sermon list and editor only the view one.
  { path: "/sermons/series", requires: SERMON_SERIES_ROUTE_PERMISSIONS },
  // The show editor needs the edit permission; the podcast list and the episode editor only the view one.
  { path: "/podcasts/shows", requires: PODCAST_SHOWS_ROUTE_PERMISSIONS },
  // Creating an announcement needs the create permission; the list and the editor only the view one.
  { path: "/announcements/new", requires: ANNOUNCEMENT_NEW_ROUTE_PERMISSIONS },
  // Creating an edition needs the create permission; listing and editing them only the view one.
  { path: "/challenges/editions/new", requires: CHALLENGE_EDITION_NEW_ROUTE_PERMISSIONS },
  // The participants list is audited, so it has its own permission.
  { path: "/challenges/participants", requires: CHALLENGE_PARTICIPANTS_ROUTE_PERMISSIONS },
  // The copy wizard and the reminder recipients need the edit permission (the API checks it too).
  { path: "/calendar/copy", requires: CALENDAR_EDIT_ROUTE_PERMISSIONS },
  { path: "/calendar/reminders", requires: CALENDAR_EDIT_ROUTE_PERMISSIONS },
  // The printable treasury documents are extractions audited under D-17: they need the export
  // permission (the API checks it too), not the one that opens the movements list.
  { path: "/movements/print", requires: [PERMISSIONS.reports.export] },
  { path: "/settings", requires: [] },
  { path: "/settings/emails", requires: [PERMISSIONS.settings.view] },
  { path: "/settings/audit", requires: [PERMISSIONS.audit.view] },
  { path: "/settings/roles/new", requires: [PERMISSIONS.roles.create], adminOnly: true },
  { path: "/settings/roles/*/edit", requires: [PERMISSIONS.roles.view], adminOnly: true },
];
