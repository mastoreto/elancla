import { PERMISSIONS } from "@ancla/contracts";
import { format } from "date-fns";
import { notFound } from "next/navigation";
import { createServerApiClient } from "@/lib/api/createServerApiClient";
import { createServerTreasuryApiClient } from "@/lib/api/createServerTreasuryApiClient";
import { createServerTreasuryPeriodsApiClient } from "@/lib/api/createServerTreasuryPeriodsApiClient";
import { type AccessSnapshot, can, canAny } from "@/lib/authz/can";
import { getAccess } from "@/lib/authz/getAccess";
import { SettingsPageContent } from "./components/settings-page-content";
import { settingsNotifications } from "./data/notifications";
import { SETTINGS_TAB_PERMISSIONS } from "./data/settings-tabs";
import type { SettingsTabValue, TreasuryConfigData } from "./types";

const CHURCH_NAME = "Iglesia El Ancla";
const CHURCH_SUBTITLE = "Administración eclesiástica";
const SETTINGS_TABS: readonly SettingsTabValue[] = [
  "users",
  "church",
  "accounts",
  "currencies",
  "categories",
  "funds",
  "treasury",
  "roles",
  "website",
  "editorial",
  "notifications",
  "account",
];
const LIST_LIMIT = "100";
const FALLBACK_TAB: SettingsTabValue = "account";

interface SettingsPageProps {
  searchParams: Promise<{ tab?: string | string[]; year?: string | string[] }>;
}

function toSettingsTab(value: string | string[] | undefined): SettingsTabValue | undefined {
  return SETTINGS_TABS.find((tab) => tab === value);
}

/** The year of the closes list; the API picks the current one when the address has none. */
function toPeriodsYear(value: string | string[] | undefined): number | undefined {
  const year = typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isInteger(year) ? year : undefined;
}

/** The months of a year with their close state, when the role may see the books. */
async function loadPeriods(access: AccessSnapshot, year: number | undefined) {
  const mayRead = canAny(access, [
    PERMISSIONS.movements.view,
    PERMISSIONS.periods.close,
    PERMISSIONS.periods.reopen,
    PERMISSIONS.periods.closeYear,
  ]);
  if (!mayRead) return null;
  const api = await createServerTreasuryPeriodsApiClient();
  const response = await api.treasury.periods.$get({
    query: year === undefined ? {} : { year: String(year) },
  });
  return response.ok ? await response.json() : null;
}

/** What each treasury tab shows, asked only when the role allows it; `null` when it may not or failed. */
async function loadTreasuryConfig(
  access: AccessSnapshot,
  periodsYear: number | undefined,
): Promise<TreasuryConfigData> {
  const api = await createServerTreasuryApiClient();
  const includeArchived = { query: { includeArchived: "true" as const } };
  const canReadSettings = canAny(access, [
    PERMISSIONS.settings.view,
    PERMISSIONS.accounts.view,
    PERMISSIONS.movements.view,
  ]);
  const canReadAccounts = can(access, PERMISSIONS.accounts.view);
  const [
    legalResponse,
    currenciesResponse,
    settingsResponse,
    accountsResponse,
    banksResponse,
    fundsResponse,
    categoriesResponse,
    periods,
  ] = await Promise.all([
    canReadSettings ? api.treasury.legal.$get() : null,
    canReadSettings ? api.treasury.currencies.$get() : null,
    canReadSettings ? api.treasury.settings.$get() : null,
    canReadAccounts ? api.treasury.accounts.$get(includeArchived) : null,
    canReadAccounts ? api.treasury.banks.$get() : null,
    can(access, PERMISSIONS.funds.view) ? api.treasury.funds.$get(includeArchived) : null,
    can(access, PERMISSIONS.categories.view) ? api.treasury.categories.$get(includeArchived) : null,
    loadPeriods(access, periodsYear),
  ]);
  return {
    legal: legalResponse?.ok ? await legalResponse.json() : null,
    currencies: currenciesResponse?.ok ? await currenciesResponse.json() : null,
    settings: settingsResponse?.ok ? await settingsResponse.json() : null,
    accounts: accountsResponse?.ok ? (await accountsResponse.json()).items : null,
    banks: banksResponse?.ok ? (await banksResponse.json()).items : null,
    funds: fundsResponse?.ok ? (await fundsResponse.json()).items : null,
    categories: categoriesResponse?.ok ? (await categoriesResponse.json()).items : null,
    periods,
    today: format(new Date(), "yyyy-MM-dd"),
  };
}

/** biome-ignore lint/style/noDefaultExport: Next.js App Router page files require default exports. */
export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const access = await getAccess();
  if (!access) notFound();

  // A person without settings permissions still reaches "Mi cuenta" (their own profile).
  const { tab: requestedTab, year: requestedYear } = await searchParams;
  const requested = toSettingsTab(requestedTab);
  const initialTab =
    requested && canAny(access, SETTINGS_TAB_PERMISSIONS[requested]) ? requested : undefined;
  const defaultTab =
    SETTINGS_TABS.find((tab) => canAny(access, SETTINGS_TAB_PERMISSIONS[tab])) ?? FALLBACK_TAB;

  const api = await createServerApiClient();
  const query = { query: { limit: LIST_LIMIT } };
  // Each list is asked only when the role allows it; `null` tells the panel it is not available.
  const [
    meResponse,
    invitationsResponse,
    usersResponse,
    rolesResponse,
    ministriesResponse,
    siteKeysResponse,
    sitesResponse,
    editorialSettingsResponse,
  ] = await Promise.all([
    api.me.$get(),
    can(access, PERMISSIONS.invitations.view) ? api.invitations.$get(query) : null,
    can(access, PERMISSIONS.users.view) ? api.users.$get(query) : null,
    can(access, PERMISSIONS.roles.view) ? api.roles.$get() : null,
    can(access, PERMISSIONS.ministryProfile.view) ? api.ministries.$get(query) : null,
    can(access, PERMISSIONS.siteKeys.view) ? api["site-keys"].$get() : null,
    can(access, PERMISSIONS.siteKeys.view) ? api.sites.$get() : null,
    can(access, PERMISSIONS.editorial.view) ? api.editorial.settings.$get() : null,
  ]);
  const me = meResponse.ok ? await meResponse.json() : null;
  const invitations = invitationsResponse?.ok ? (await invitationsResponse.json()).items : null;
  const users = usersResponse?.ok ? (await usersResponse.json()).items : null;
  const roles = rolesResponse?.ok ? await rolesResponse.json() : null;
  const ministries = ministriesResponse?.ok ? (await ministriesResponse.json()).items : null;
  const siteKeys = siteKeysResponse?.ok ? await siteKeysResponse.json() : null;
  const sites = sitesResponse?.ok ? await sitesResponse.json() : null;
  const editorialSettings = editorialSettingsResponse?.ok
    ? await editorialSettingsResponse.json()
    : null;
  const treasury = await loadTreasuryConfig(access, toPeriodsYear(requestedYear));
  const tab = initialTab ?? defaultTab;

  return (
    <SettingsPageContent
      // A new ?tab= (e.g. "Mi cuenta" from the sidebar menu) remounts the content on that tab.
      key={tab}
      initialTab={tab}
      invitations={invitations}
      me={me}
      churchName={CHURCH_NAME}
      churchSubtitle={CHURCH_SUBTITLE}
      treasury={treasury}
      editorialSettings={editorialSettings}
      ministries={ministries}
      notifications={settingsNotifications}
      roles={roles}
      siteKeys={siteKeys}
      sites={sites}
      users={users}
    />
  );
}
