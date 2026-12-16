import type { ChallengeOpenQuestionsAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the open question routes of the summer challenge (plan 1.16), for the browser.
 * They live on their own router, like the rest of the challenge, to keep `hc` inside the
 * instantiation depth limit.
 */
export const challengeOpenQuestionsApiClient = hc<ChallengeOpenQuestionsAppType>("/api");
