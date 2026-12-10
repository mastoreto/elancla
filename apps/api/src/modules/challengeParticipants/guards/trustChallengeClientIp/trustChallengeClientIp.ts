import { CHALLENGE_CLIENT_IP_HEADER } from "@ancla/contracts";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../../../../core/context";

const MAX_ADDRESS_LENGTH = 64;

/**
 * The challenge site calls the API from its own server, so the visitor's address comes in
 * `X-Challenge-Client-Ip` (D-63). It is trusted only here, after the CHALLENGE site key was
 * checked: without a valid key the request never gets this far. Rate limits then count visitors.
 */
export const trustChallengeClientIp: MiddlewareHandler<AppEnv> = async (
  c,
  next,
) => {
  const address = c.req.header(CHALLENGE_CLIENT_IP_HEADER)?.trim();
  if (address && address.length <= MAX_ADDRESS_LENGTH)
    c.get("ctx").ip = address;
  await next();
};
