import type { TreasuryPeriodsAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the month closes and the fiscal-year close, for the browser (same origin, the
 * session cookie travels by itself). They live on their own router: chained into `TreasuryAppType`
 * the client type goes over TypeScript's instantiation depth limit.
 */
export const treasuryPeriodsApiClient = hc<TreasuryPeriodsAppType>("/api");
