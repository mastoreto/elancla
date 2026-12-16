import { z } from "zod";

const apiEnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  // Normalized to a bare origin so it compares equal to the browser's `Origin` header.
  CRM_ORIGIN: z.url().transform((value) => new URL(value).origin),
  // Empty or missing disables Google sign-in (the CRM's and the challenge's, which runs on the
  // server with this same client), so local work and tests do not need credentials.
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  // Empty or missing disables the video platform (`getVideoPlatform()` is null): lookup answers
  // 503 and the live check says "not live".
  YOUTUBE_API_KEY: z.string().default(""),
  // `test` (from .env.test) makes `getVideoPlatform()` serve recorded YouTube responses with no key.
  APP_ENV: z.string().default("local"),
  SMTP_URL: z.string().min(1),
  MAIL_FROM: z.string().min(1),
  // Secret of the anonymous post-view hash (HMAC of day + ip + user agent).
  VIEW_HASH_SECRET: z.string().min(32),
  // Key of the newsletter unsubscribe token (HMAC of the subscriber id): changing it invalidates
  // every unsubscribe link already sent.
  NEWSLETTER_TOKEN_SECRET: z.string().min(32),
  // Web Push of the challenge (D-64). Empty turns reminders off; generate with `bunx web-push
  // generate-vapid-keys`. The subject is a mailto: or https: contact for the push services.
  VAPID_PUBLIC_KEY: z.string().default(""),
  VAPID_PRIVATE_KEY: z.string().default(""),
  VAPID_SUBJECT: z.string().default(""),
  // Question bank generation (plan 1.14). Server-only: the key never reaches the sites or the app.
  // Without it, generating questions fails with a clear error (503) and nothing else is affected.
  OPENAI_API_KEY: z.string().default(""),
  // YouVersion Platform App Key (D-66): the questions are written from the NVI read live from it.
  // Empty falls back to the RV1909 stored in the database (local, tests, e2e).
  YOUVERSION_APP_KEY: z.string().default(""),
  OPENAI_QUESTION_MODEL: z.string().min(1).default("gpt-6-luna"),
  // `fake` writes deterministic questions with no network: tests, CI and e2e (.env.test).
  QUESTION_GENERATOR: z.enum(["openai", "fake"]).default("openai"),
  // Kill switch of the church codes and the in-app administration of the challenge (plan 1.15):
  // "false" answers 404 on those routes and the apps hide the rows. On by default.
  CHALLENGE_CHURCHES_ENABLED: z
    .string()
    .default("true")
    .transform((value) => value.trim().toLowerCase() !== "false"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

let cached: ApiEnv | undefined;

/**
 * Validated environment of the API. Lazy on purpose: it runs on the first request, never at
 * import time, so `next build` does not need runtime secrets.
 * ponytail: lives here until phase 0.8 moves per-app env schemas into packages/env.
 */
export function getApiEnv(): ApiEnv {
  if (cached) return cached;
  const result = apiEnvSchema.safeParse(process.env);
  if (!result.success) {
    const names = result.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ");
    throw new Error(`Invalid API environment: ${names}`);
  }
  cached = result.data;
  return cached;
}
