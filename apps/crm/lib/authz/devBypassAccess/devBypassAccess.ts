import { type MePermissionsDto, SUMMARY_WIDGET_KEYS } from "@ancla/contracts";

/** Without a session (development bypass) the screens must still render: full access, no roles. */
export const DEV_BYPASS_ACCESS: MePermissionsDto = {
  isAdmin: true,
  roles: [],
  grants: [],
  ministryIds: [],
  summaryWidgets: SUMMARY_WIDGET_KEYS,
  summaryOrder: [],
};
