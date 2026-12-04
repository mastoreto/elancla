import type { MePermissionsDto, RoleDto } from "@ancla/contracts";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { isDevAuthBypassEnabled } from "@/lib/dev-auth-bypass";
import { ACCESS_HEADER, parseAccess } from "../accessHeader";
import { DEV_BYPASS_ACCESS } from "../devBypassAccess";
import { loadAccessFromApi } from "../loadAccessFromApi";
import { applyRolePreview, ROLE_PREVIEW_COOKIE } from "../rolePreview";

/** The signed-in user's own permissions. The proxy passes them in an internal header. */
const getOwnAccess = cache(async (): Promise<MePermissionsDto | null> => {
  if (isDevAuthBypassEnabled()) return DEV_BYPASS_ACCESS;
  const requestHeaders = await headers();
  const fromProxy = parseAccess(requestHeaders.get(ACCESS_HEADER));
  return fromProxy ?? (await loadAccessFromApi(requestHeaders.get("cookie")));
});

export interface RolePreview {
  /** The roles an admin may preview; the admin role is their own view. */
  roles: RoleDto[];
  active: RoleDto | undefined;
}

/** `null` when the signed-in user is not an admin (or there is no session to ask the API with). */
export const getRolePreview = cache(async (): Promise<RolePreview | null> => {
  const access = await getOwnAccess();
  if (!access?.isAdmin || isDevAuthBypassEnabled()) return null;
  const response = await (await createServerApiClient()).roles.$get();
  if (!response.ok) return null;
  const roles = (await response.json()).filter((role) => role.key !== "admin");
  const activeId = (await cookies()).get(ROLE_PREVIEW_COOKIE)?.value;
  return { roles, active: roles.find((role) => role.id === activeId) };
});

/**
 * Permissions the screens render with for this request: the signed-in user's, or those of the role
 * an admin is previewing. `null` when there is no valid session. The proxy and the API ignore the
 * preview, so it is visual only.
 */
export const getAccess = cache(async (): Promise<MePermissionsDto | null> => {
  const access = await getOwnAccess();
  if (!access) return null;
  return applyRolePreview(access, (await getRolePreview())?.active);
});
