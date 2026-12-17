import type { Permission } from "@ancla/contracts";
import { PERMISSIONS } from "@ancla/contracts";
import type { ChurchRouteSegment } from "@/lib/church";

/** Any one of these opens Configuración (each tab then checks its own permission). */
export const SETTINGS_PERMISSIONS = [
  PERMISSIONS.settings.view,
  PERMISSIONS.users.view,
  PERMISSIONS.roles.view,
  PERMISSIONS.invitations.view,
  PERMISSIONS.audit.view,
] as const satisfies readonly Permission[];

/** Any one of these shows a Configuración section (`?tab=`); an empty list shows it to everyone. */
export const SETTINGS_TAB_PERMISSIONS = {
  users: [PERMISSIONS.users.view],
  church: [PERMISSIONS.settings.view],
  accounts: [PERMISSIONS.accounts.view],
  currencies: [PERMISSIONS.settings.view, PERMISSIONS.accounts.view],
  legal: [PERMISSIONS.settings.view],
  categories: [PERMISSIONS.categories.view],
  funds: [PERMISSIONS.funds.view],
  treasury: [PERMISSIONS.settings.view, PERMISSIONS.accounts.view],
  roles: [PERMISSIONS.roles.view],
  website: [PERMISSIONS.siteKeys.view],
  editorial: [PERMISSIONS.editorial.view],
  notifications: [PERMISSIONS.settings.view],
  audit: [PERMISSIONS.audit.view],
  account: [],
} as const satisfies Record<string, readonly Permission[]>;

/** The Configuración sections gathered under one "Tesorería" view, as tabs in this order. */
export const TREASURY_SETTINGS_TABS = [
  "accounts",
  "currencies",
  "legal",
  "categories",
  "funds",
  "treasury",
] as const satisfies readonly (keyof typeof SETTINGS_TAB_PERMISSIONS)[];

/** Team profiles live under /website but have their own permission resource. */
export const PEOPLE_ROUTE_PERMISSIONS = [
  PERMISSIONS.people.view,
] as const satisfies readonly Permission[];

/** Simple pages live under /website but have their own permission resource. */
export const PAGES_ROUTE_PERMISSIONS = [
  PERMISSIONS.pages.view,
] as const satisfies readonly Permission[];

/** The visit page lives under /website but has its own permission resource. */
export const VISIT_ROUTE_PERMISSIONS = [
  PERMISSIONS.visit.view,
] as const satisfies readonly Permission[];

/** The landing mosaic and the categories live under /ministries but need the edit permission. */
export const MINISTRY_CONFIG_ROUTE_PERMISSIONS = [
  PERMISSIONS.ministryProfile.edit,
] as const satisfies readonly Permission[];

/** The copy wizard and the reminder recipients live under /calendar but only make sense to editors. */
export const CALENDAR_EDIT_ROUTE_PERMISSIONS = [
  PERMISSIONS.events.edit,
] as const satisfies readonly Permission[];

/** The sermon series live under /sermons but only make sense to editors (the API checks it too). */
export const SERMON_SERIES_ROUTE_PERMISSIONS = [
  PERMISSIONS.sermons.edit,
] as const satisfies readonly Permission[];

/** The show editor lives under /podcasts but only makes sense to editors (the API checks it too). */
export const PODCAST_SHOWS_ROUTE_PERMISSIONS = [
  PERMISSIONS.podcasts.edit,
] as const satisfies readonly Permission[];

/** The new-announcement form only makes sense to who can create (the API checks it too). */
export const ANNOUNCEMENT_NEW_ROUTE_PERMISSIONS = [
  PERMISSIONS.announcements.create,
] as const satisfies readonly Permission[];

/** The new-edition form only makes sense to who can create (the API checks it too). */
export const CHALLENGE_EDITION_NEW_ROUTE_PERMISSIONS = [
  PERMISSIONS.challenges.create,
] as const satisfies readonly Permission[];

/** Listing the participants is audited (D-62): it needs its own permission, not just `challenges:view`. */
export const CHALLENGE_PARTICIPANTS_ROUTE_PERMISSIONS = [
  PERMISSIONS.challengeParticipants.view,
] as const satisfies readonly Permission[];

/**
 * What a signed-in user needs to see each section: any one of the listed permissions; an empty
 * list means every signed-in user. The sidebar and the route guards read this same table.
 */
export const ROUTE_PERMISSIONS = {
  resume: [],
  movements: [PERMISSIONS.movements.view],
  requests: [PERMISSIONS.requests.view],
  receipts: [PERMISSIONS.vouchers.view],
  vouchers: [PERMISSIONS.vouchers.view],
  projects: [PERMISSIONS.projects.view],
  budgets: [PERMISSIONS.budgets.view],
  // ponytail: inventory has no permission resource of its own yet; it follows movements.
  inventory: [PERMISSIONS.movements.view],
  voting: [PERMISSIONS.voting.view],
  assembly: [PERMISSIONS.voting.view],
  reports: [PERMISSIONS.reports.view],
  website: [PERMISSIONS.site.view],
  blog: [PERMISSIONS.blogPosts.view],
  podcasts: [PERMISSIONS.podcasts.view],
  newsletter: [PERMISSIONS.newsletter.view],
  announcements: [PERMISSIONS.announcements.view],
  challenges: [PERMISSIONS.challenges.view],
  sermons: [PERMISSIONS.sermons.view],
  ministries: [PERMISSIONS.ministryProfile.view],
  calendar: [PERMISSIONS.events.view],
  settings: SETTINGS_PERMISSIONS,
} as const satisfies Record<ChurchRouteSegment, readonly Permission[]>;
