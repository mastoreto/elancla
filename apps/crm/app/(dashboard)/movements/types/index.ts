import type {
  FundDto,
  MovementDetailDto,
  MovementDto,
  MovementListQuery,
  MovementTotalsDto,
  TreasuryAccountDto,
  TreasuryCategoryDto,
} from "@ancla/contracts";

/** What the list filters by; it travels in the URL so a filtered view can be shared. */
export type MovementFilters = Omit<MovementListQuery, "cursor" | "limit">;

/** Everything the address of the screen says: the filters, how many rows and the open movement. */
export interface MovementsView {
  filters: MovementFilters;
  /** How many rows of the list to show; "Ver más" asks for more. */
  rows: number;
  /** The movement whose detail panel is open. */
  detailId: string | null;
}

/** The catalogs the filters and the forms choose from. */
export interface MovementsLookups {
  accounts: TreasuryAccountDto[];
  funds: FundDto[];
  categories: TreasuryCategoryDto[];
}

export interface RunningBalanceAnchor {
  /** The account's balance on `date`, as a decimal string. */
  balance: string;
  currency: string;
  date: string;
}

export interface MovementsPageData {
  view: MovementsView;
  items: MovementDto[];
  totals: MovementTotalsDto[];
  hasMore: boolean;
  lookups: MovementsLookups;
  detail: MovementDetailDto | null;
  /** Set when the list is of one account with nothing but a period, so a running balance holds. */
  runningBalance: RunningBalanceAnchor | null;
  currentUserId: string | null;
  /** The treasury's current day (`YYYY-MM-DD`). */
  today: string;
}
