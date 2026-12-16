import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../../../../core/context";
import { getApiEnv } from "../../../../core/env";
import { ChurchesDisabledError } from "../../domain";

/** 404 on the church routes while `CHALLENGE_CHURCHES_ENABLED` is off (the kill switch). */
export const requireChurchesEnabled: MiddlewareHandler<AppEnv> = async (
  _c,
  next,
) => {
  if (!getApiEnv().CHALLENGE_CHURCHES_ENABLED)
    throw new ChurchesDisabledError();
  await next();
};
