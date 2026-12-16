import type { TreasuryAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the treasury routes (settings, legal data, currencies, banks, accounts, funds,
 * categories), for the browser (same origin, the session cookie travels by itself). They live on
 * their own router: chained into `AppType` they push the client type over TypeScript's
 * instantiation depth limit.
 */
export const treasuryApiClient = hc<TreasuryAppType>("/api");
