import type { ChallengeQuestionsAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the question bank routes of the summer challenge (plan 1.14), for the browser.
 * They live on their own router, like the rest of the challenge, to keep `hc` inside the
 * instantiation depth limit.
 */
export const challengeQuestionsApiClient = hc<ChallengeQuestionsAppType>("/api");
