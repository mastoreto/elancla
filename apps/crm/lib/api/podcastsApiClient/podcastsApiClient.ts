import type { PodcastsAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the podcast routes (shows and episodes), for the browser (same origin, the
 * session cookie travels by itself). They live on their own router: chained into `AppType` they
 * push the client type over TypeScript's instantiation depth limit. The episode's content (title,
 * guests, date) goes through `apiClient.editorial`, like any editorial type.
 */
export const podcastsApiClient = hc<PodcastsAppType>("/api");
