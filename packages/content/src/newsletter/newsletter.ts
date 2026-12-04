// subscribeNewsletter, confirmNewsletter and unsubscribeNewsletter: the public newsletter actions
// of the web. Unlike the reads they are never cached and never throw: each answers with an outcome
// the web turns into a message (the API being down is `failed`, not an exception).

import type { SubscribeNewsletterBody } from "@ancla/contracts";
import { PublicApiError, type PublicClient } from "../publicClient";
import { createPublicClientFromEnv } from "../site";

export type { SubscribeNewsletterBody };

const STATUS_CONFLICT = 409;
const STATUS_GONE = 410;
const STATUS_TOO_MANY_REQUESTS = 429;

/** `accepted` says nothing about the email: the API answers the same for known and unknown ones. */
export type SubscribeOutcome =
  | "accepted"
  | "unavailable"
  | "rateLimited"
  | "failed";
export type TokenOutcome = "ok" | "invalid" | "failed";

export interface NewsletterActionsOptions {
  /** `null` when the site is not configured for the API: every action is `failed`, no network. */
  client: PublicClient | null;
  warn?: (message: string, error: unknown) => void;
}

export interface NewsletterActions {
  subscribe(body: SubscribeNewsletterBody): Promise<SubscribeOutcome>;
  confirm(token: string): Promise<TokenOutcome>;
  unsubscribe(token: string): Promise<TokenOutcome>;
}

export function createNewsletterActions(
  options: NewsletterActionsOptions,
): NewsletterActions {
  const { client, warn = (message, error) => console.warn(message, error) } =
    options;

  /** Runs `call`; a status in `handled` becomes its outcome, anything else is a failure. */
  async function run<Outcome extends string>(
    call: (client: PublicClient) => Promise<void>,
    success: Outcome,
    handled: Readonly<Record<number, Outcome>>,
    failure: Outcome,
  ): Promise<Outcome> {
    if (!client) return failure;
    try {
      await call(client);
      return success;
    } catch (error) {
      const known =
        error instanceof PublicApiError && error.status !== null
          ? handled[error.status]
          : undefined;
      if (known) return known;
      warn("[@ancla/content] newsletter request failed", error);
      return failure;
    }
  }

  return {
    subscribe: (body) =>
      run<SubscribeOutcome>(
        (api) => api.subscribeNewsletter(body),
        "accepted",
        {
          [STATUS_CONFLICT]: "unavailable",
          [STATUS_TOO_MANY_REQUESTS]: "rateLimited",
        },
        "failed",
      ),
    confirm: (token) =>
      run<TokenOutcome>(
        (api) => api.confirmNewsletter(token),
        "ok",
        { [STATUS_GONE]: "invalid" },
        "failed",
      ),
    unsubscribe: (token) =>
      run<TokenOutcome>(
        (api) => api.unsubscribeNewsletter(token),
        "ok",
        { [STATUS_GONE]: "invalid" },
        "failed",
      ),
  };
}

let defaultActions: NewsletterActions | null = null;

function actions(): NewsletterActions {
  defaultActions ??= createNewsletterActions({
    client: createPublicClientFromEnv(process.env),
  });
  return defaultActions;
}

/** Asks to join the newsletter. Server side only. Never throws. */
export function subscribeNewsletter(
  body: SubscribeNewsletterBody,
): Promise<SubscribeOutcome> {
  return actions().subscribe(body);
}

/** Confirms the subscription with the email token. Server side only. Never throws. */
export function confirmNewsletter(token: string): Promise<TokenOutcome> {
  return actions().confirm(token);
}

/** Unsubscribes with the email token. Server side only. Never throws. */
export function unsubscribeNewsletter(token: string): Promise<TokenOutcome> {
  return actions().unsubscribe(token);
}
