import {
  fromPermission,
  PERMISSIONS,
  type Permission,
  type PermissionGrant,
} from "../../authz";

export type SummaryWidgetGroup = "treasury" | "content" | "mine";

export interface SummaryWidget {
  key: string;
  group: SummaryWidgetGroup;
  /** Permission needed to see it; without one, any signed-in user may. */
  requires?: Permission;
  /** It shows money of the whole church, so an `own` or `ministry` scope is not enough. */
  churchWide?: boolean;
  /** Shown whenever the requirements hold: a role cannot switch it off. */
  fixed?: boolean;
  /** It is about the budgets of the person's ministries, so they need at least one. */
  needsMinistry?: boolean;
}

/** Every card of the CRM summary. Which ones a role shows is stored in `Role.summaryWidgets`. */
export const SUMMARY_WIDGETS = [
  {
    key: "treasury.balances",
    group: "treasury",
    requires: PERMISSIONS.movements.view,
    churchWide: true,
  },
  {
    key: "treasury.recentMovements",
    group: "treasury",
    requires: PERMISSIONS.movements.view,
    churchWide: true,
  },
  {
    key: "treasury.pendingApprovals",
    group: "treasury",
    requires: PERMISSIONS.requests.approve,
    churchWide: true,
  },
  {
    key: "treasury.projectBudgets",
    group: "treasury",
    requires: PERMISSIONS.projects.view,
    churchWide: true,
  },
  {
    key: "treasury.notes",
    group: "treasury",
    requires: PERMISSIONS.movements.view,
    churchWide: true,
  },
  {
    key: "my.requests",
    group: "mine",
    requires: PERMISSIONS.requests.create,
    fixed: true,
  },
  {
    key: "my.budgetMovements",
    group: "mine",
    requires: PERMISSIONS.budgets.view,
    fixed: true,
    needsMinistry: true,
  },
  { key: "editorial.inbox", group: "content" },
  { key: "blog.stats", group: "content", requires: PERMISSIONS.blogPosts.view },
  {
    key: "sermons.stats",
    group: "content",
    requires: PERMISSIONS.sermons.view,
  },
  {
    key: "podcasts.stats",
    group: "content",
    requires: PERMISSIONS.podcasts.view,
  },
  {
    key: "events.upcoming",
    group: "content",
    requires: PERMISSIONS.events.view,
  },
  {
    key: "calendar.pending",
    group: "content",
    requires: PERMISSIONS.events.view,
  },
] as const satisfies readonly SummaryWidget[];

export type SummaryWidgetKey = (typeof SUMMARY_WIDGETS)[number]["key"];

export const SUMMARY_WIDGET_KEYS = SUMMARY_WIDGETS.map(
  (widget) => widget.key,
) as [SummaryWidgetKey, ...SummaryWidgetKey[]];

export function isSummaryWidgetKey(value: string): value is SummaryWidgetKey {
  return (SUMMARY_WIDGET_KEYS as string[]).includes(value);
}

export interface SummaryAccess {
  isAdmin: boolean;
  grants: readonly PermissionGrant[];
}

/** Whether the permissions cover the card. The configuration of a role can never widen this. */
export function allowsSummaryWidget(
  widget: SummaryWidget,
  access: SummaryAccess,
): boolean {
  if (!widget.requires || access.isAdmin) return true;
  const { resource, action } = fromPermission(widget.requires);
  return access.grants.some(
    (grant) =>
      grant.resource === resource &&
      grant.action === action &&
      (!widget.churchWide || grant.scope === "all"),
  );
}

/**
 * The cards a person sees: permitted, and either fixed or chosen by one of their roles. This holds
 * for the admin role too: it has every permission, but its cards are chosen like any other.
 */
export function visibleSummaryWidgets(
  access: SummaryAccess & {
    ministryIds: readonly string[];
    summaryWidgets: readonly string[];
  },
): Set<SummaryWidgetKey> {
  const visible = SUMMARY_WIDGETS.filter((widget: SummaryWidget) => {
    if (widget.needsMinistry && access.ministryIds.length === 0) return false;
    const chosen = widget.fixed || access.summaryWidgets.includes(widget.key);
    return chosen && allowsSummaryWidget(widget, access);
  });
  return new Set(visible.map((widget) => widget.key));
}
