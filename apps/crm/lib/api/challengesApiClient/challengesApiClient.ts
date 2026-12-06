import type { ChallengesAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the summer challenge routes (editions, active edition, devotionals), for the
 * browser. They live on their own router, like the announcements. The content of a devotional
 * goes through `apiClient.editorial`, like any editorial type.
 */
export const challengesApiClient = hc<ChallengesAppType>("/api");
