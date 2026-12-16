import { IDEMPOTENCY_KEY_HEADER } from "@ancla/contracts";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../../context";
import { UnauthenticatedError, ValidationError } from "../../errors";
import {
  IdempotencyInProgressError,
  IdempotencyKeyReusedError,
} from "./idempotencyErrors";
import { claimKey, releaseKey, storeResponse } from "./idempotencyStore";

/** A key is kept a day: long enough for any retry, short enough not to pile up. */
export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
export const IDEMPOTENT_REPLAY_HEADER = "Idempotent-Replayed";

const KEY_PATTERN = /^[A-Za-z0-9_.:-]{8,128}$/;
const SUCCESS_STATUS_MIN = 200;
const SUCCESS_STATUS_MAX = 299;

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Makes a creation safe to retry (a double click, a timeout): a request that carries an
 * `Idempotency-Key` runs once per organization, user and key, and the same key answers with the
 * stored response afterwards. Without the header the route behaves as always. Runs after
 * `requireSession`.
 *
 * Only successful answers are kept; a failure frees the key. The stored response is written after
 * the handler's own transaction commits, so a crash in between leaves the key "in progress" until
 * it expires: a retry then gets 409 rather than a second entry.
 */
export function idempotent(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const key = c.req.header(IDEMPOTENCY_KEY_HEADER);
    if (key === undefined) return next();
    if (!KEY_PATTERN.test(key)) {
      throw new ValidationError("Invalid Idempotency-Key", [
        {
          path: IDEMPOTENCY_KEY_HEADER,
          message:
            "Use 8 to 128 letters, digits, dots, colons, dashes or underscores",
        },
      ]);
    }
    const { user, organizationId } = c.get("ctx");
    if (!user || !organizationId) throw new UnauthenticatedError();

    const requestHash = await sha256Hex(
      `${c.req.method}\n${c.req.path}\n${await c.req.text()}`,
    );
    const claim = await claimKey(
      { organizationId, userId: user.id, key },
      requestHash,
      new Date(Date.now() + IDEMPOTENCY_TTL_MS),
    );

    if (!claim.claimed) {
      const { existing } = claim;
      if (existing.requestHash !== requestHash)
        throw new IdempotencyKeyReusedError();
      if (existing.responseStatus === null)
        throw new IdempotencyInProgressError();
      return c.json(
        existing.responseBody as object,
        existing.responseStatus as 201,
        {
          [IDEMPOTENT_REPLAY_HEADER]: "true",
        },
      );
    }

    try {
      await next();
    } catch (error) {
      await releaseKey(claim.id);
      throw error;
    }
    if (
      c.res.status < SUCCESS_STATUS_MIN ||
      c.res.status > SUCCESS_STATUS_MAX
    ) {
      await releaseKey(claim.id);
      return;
    }
    await storeResponse(claim.id, {
      status: c.res.status,
      body: await c.res.clone().json(),
    });
  };
}
