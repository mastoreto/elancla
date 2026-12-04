import type { AnnouncementsAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the announcement routes (list, create, delete), for the browser (same origin,
 * the session cookie travels by itself). They live on their own router, like the podcasts: chained
 * into `AppType` they push the client type over TypeScript's instantiation depth limit. The
 * content of an announcement goes through `apiClient.editorial`, like any editorial type.
 */
export const announcementsApiClient = hc<AnnouncementsAppType>("/api");
