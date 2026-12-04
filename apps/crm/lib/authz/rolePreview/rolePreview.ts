import type { MePermissionsDto, RoleDto } from "@ancla/contracts";
import { resolveChurchRoute } from "@/lib/proxy/resolveChurchRoute";
import { canAny } from "../can";
import { matchRouteRule } from "../matchRouteRule";

/** Holds the id of the role an admin is previewing. It can only take access away. */
export const ROLE_PREVIEW_COOKIE = "iekklesia-preview-role";

/**
 * The access the screens should render with while an admin previews `role`. Anyone who is not an
 * admin keeps their own access, whatever the cookie says.
 */
export function applyRolePreview(
  access: MePermissionsDto,
  role: RoleDto | undefined,
): MePermissionsDto {
  if (!(access.isAdmin && role)) return access;
  return {
    isAdmin: false,
    roles: [{ id: role.id, name: role.name }],
    grants: role.grants,
    ministryIds: access.ministryIds,
    summaryWidgets: role.summaryWidgets,
    summaryOrder: role.summaryOrder,
  };
}

/** Whether `access` may open the page at `pathname` (church or internal URL). */
export function canOpenPath(access: MePermissionsDto, pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  const resolution = resolveChurchRoute({ segments, isInternalRewrite: true });
  const rule = matchRouteRule(resolution.type === "pass" ? pathname : resolution.pathname);
  if (!rule) return true;
  if (rule.adminOnly && !access.isAdmin) return false;
  return canAny(access, rule.requires);
}
