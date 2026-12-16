import type { ChallengeChurchesAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the challenge churches routes (plan 1.15), for the browser. They live on their
 * own router, like the rest of the challenge, to keep `hc` inside the instantiation depth limit.
 */
export const challengeChurchesApiClient = hc<ChallengeChurchesAppType>("/api");
