import {
  isMaintenancePreviewToken,
  maintenancePreviewTokenOf,
  verifyMaintenancePreviewKey,
} from "../../../site";
import { findMaintenancePreviewKeyHash } from "../../data";

/** The token for the cookie when `key` is the maintenance preview key; `null` otherwise. */
export async function grantMaintenancePreview(
  organizationId: string,
  key: string,
): Promise<string | null> {
  const stored = await findMaintenancePreviewKeyHash(organizationId);
  if (!stored || !verifyMaintenancePreviewKey(key, stored)) return null;
  return maintenancePreviewTokenOf(stored);
}

/** Whether a token from `grantMaintenancePreview` still holds (the key has not changed). */
export async function checkMaintenancePreview(
  organizationId: string,
  token: string,
): Promise<boolean> {
  const stored = await findMaintenancePreviewKeyHash(organizationId);
  return stored !== null && isMaintenancePreviewToken(token, stored);
}
