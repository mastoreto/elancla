import type {
  BankDto,
  FundDto,
  PeriodListDto,
  Permission,
  PermissionScope,
  TreasuryAccountDto,
  TreasuryCategoryDto,
  TreasuryCurrenciesDto,
  TreasuryLegalDto,
  TreasurySettingsDto,
} from "@ancla/contracts";

export type SettingsTabValue =
  | "users"
  | "church"
  | "accounts"
  | "currencies"
  | "categories"
  | "funds"
  | "treasury"
  | "roles"
  | "website"
  | "editorial"
  | "notifications"
  | "audit"
  | "account";

export interface SettingsSelectOption {
  value: string;
  label: string;
}

/** The cells a role grants: permission to its scope. A missing key means "not granted". */
export type PermissionGrid = Partial<Record<Permission, PermissionScope>>;

export type PermissionPresetId = "readonly" | "operational" | "full";

/**
 * What the treasury tabs read from the API. Each part is `null` when the caller may not see it
 * (the API answered 403) or it failed to load, so the tab shows nothing instead of stale data.
 */
export interface TreasuryConfigData {
  legal: TreasuryLegalDto | null;
  currencies: TreasuryCurrenciesDto | null;
  settings: TreasurySettingsDto | null;
  accounts: TreasuryAccountDto[] | null;
  banks: BankDto[] | null;
  funds: FundDto[] | null;
  categories: TreasuryCategoryDto[] | null;
  /** The months of the chosen year with their close state. */
  periods: PeriodListDto | null;
  /** The treasury's current day (`YYYY-MM-DD`). */
  today: string;
}

export interface NotificationRule {
  id: string;
  title: string;
  description: string;
  inApp: boolean;
  email: boolean;
}

export interface NotificationSettings {
  rules: NotificationRule[];
  threshold: string;
  thresholdCurrency: string;
  dailySummary: boolean;
  summaryHour: string;
}
