import {
  isSummaryWidgetKey,
  type RoleDto,
  SUMMARY_ITEM_IDS,
} from "@ancla/contracts";
import { toPermissionGrants } from "../../../../../core/authz";
import type { RoleRow } from "../../data";

export function toRoleDto(row: RoleRow): RoleDto {
  return {
    id: row.id,
    key: row.key,
    name: row.name,
    description: row.description,
    persistentSession: row.persistentSession,
    maxSessionSeconds: row.maxSessionSeconds,
    memberCount: row._count.members,
    grants: toPermissionGrants(row.permissions),
    // A card removed from the catalog may still be stored.
    summaryWidgets: row.summaryWidgets.filter(isSummaryWidgetKey),
    summaryOrder: row.summaryOrder.filter(
      (id): id is RoleDto["summaryOrder"][number] =>
        (SUMMARY_ITEM_IDS as readonly string[]).includes(id),
    ),
  };
}
