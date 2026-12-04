// grantPreview and checkPreview: the maintenance preview of the web. Like the newsletter actions
// they are never cached and never throw: the API being down means "no preview", not an exception.

import { PublicApiError, type PublicClient } from "../publicClient";
import { createPublicClientFromEnv } from "../site";

const STATUS_FORBIDDEN = 403;
const STATUS_TOO_MANY_REQUESTS = 429;

export type PreviewGrant =
  | { ok: true; token: string }
  | { ok: false; reason: "wrongKey" | "rateLimited" | "failed" };

export interface PreviewActions {
  grant(key: string, visitorIp: string): Promise<PreviewGrant>;
  check(token: string): Promise<boolean>;
}

export function createPreviewActions(options: {
  /** `null` when the site is not configured for the API: no preview, no network. */
  client: PublicClient | null;
  warn?: (message: string, error: unknown) => void;
}): PreviewActions {
  const { client, warn = (message, error) => console.warn(message, error) } =
    options;
  const statusOf = (error: unknown): number | null =>
    error instanceof PublicApiError ? error.status : null;

  return {
    async grant(key, visitorIp) {
      if (!client) return { ok: false, reason: "failed" };
      try {
        return {
          ok: true,
          token: await client.grantPreviewAccess(key, visitorIp),
        };
      } catch (error) {
        const status = statusOf(error);
        if (status === STATUS_FORBIDDEN)
          return { ok: false, reason: "wrongKey" };
        if (status === STATUS_TOO_MANY_REQUESTS) {
          return { ok: false, reason: "rateLimited" };
        }
        warn("[@ancla/content] preview access failed", error);
        return { ok: false, reason: "failed" };
      }
    },
    async check(token) {
      if (!client) return false;
      try {
        await client.checkPreviewAccess(token);
        return true;
      } catch (error) {
        if (statusOf(error) !== STATUS_FORBIDDEN) {
          warn("[@ancla/content] preview check failed", error);
        }
        return false;
      }
    },
  };
}

let defaultActions: PreviewActions | null = null;

function actions(): PreviewActions {
  defaultActions ??= createPreviewActions({
    client: createPublicClientFromEnv(process.env),
  });
  return defaultActions;
}

/** Trades the maintenance preview key for a token. Server side only. Never throws. */
export function grantPreview(
  key: string,
  visitorIp: string,
): Promise<PreviewGrant> {
  return actions().grant(key, visitorIp);
}

/** Whether a preview token still holds. Server side only. Never throws. */
export function checkPreview(token: string): Promise<boolean> {
  return actions().check(token);
}
