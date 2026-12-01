import type { SermonsAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the sermon routes (sermons, series, platform lookup), for the browser (same
 * origin, the session cookie travels by itself). They live on their own router: chained into
 * `AppType` they push the client type over TypeScript's instantiation depth limit. The sermon's
 * content (title, passages, preacher) goes through `apiClient.editorial`, like any editorial type.
 */
export const sermonsApiClient = hc<SermonsAppType>("/api");
