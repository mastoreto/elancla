import type { NewsletterAppType } from "@ancla/api";
import { hc } from "hono/client";

/**
 * Typed client of the newsletter CRM routes (subscribers and issues), for the browser (same
 * origin, the session cookie travels by itself). They live on their own router, like the
 * podcasts: chained into `AppType` they would push the client type over TypeScript's
 * instantiation depth limit.
 */
export const newsletterApiClient = hc<NewsletterAppType>("/api");
