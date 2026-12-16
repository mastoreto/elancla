import {
  PERMISSIONS,
  treasuryCurrenciesDto,
  treasuryLegalDto,
  treasurySettingsDto,
  updateTreasuryCurrenciesBody,
  updateTreasuryLegalBody,
  updateTreasurySettingsBody,
} from "@ancla/contracts";
import { createRoute } from "@hono/zod-openapi";
import { requireSession } from "../../core/auth";
import { requireAnyPermission, requirePermission } from "../../core/authz";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import {
  guardedResponses,
  jsonResponse,
  problemResponse,
} from "../../core/openapi";
import {
  getTreasuryCurrencies,
  getTreasuryLegal,
  getTreasurySettings,
  updateTreasuryCurrencies,
  updateTreasuryLegal,
  updateTreasurySettings,
} from "./useCases";

const TAGS = ["treasury"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

/**
 * Whoever works with accounts or movements needs the parameters and the legal header; whoever sees
 * the settings screen reads them too.
 */
const canRead = requireAnyPermission(
  PERMISSIONS.accounts.view,
  PERMISSIONS.movements.view,
  PERMISSIONS.settings.view,
);

const getSettingsRoute = createRoute({
  method: "get",
  path: "/treasury/settings",
  tags: TAGS,
  summary:
    "The treasury parameters (start date, board quorum, retention years); the defaults with version 0 until saved.",
  middleware: [requireSession, canRead],
  responses: {
    200: jsonResponse("The settings", treasurySettingsDto),
    ...guardedResponses,
  },
});

const patchSettingsRoute = createRoute({
  method: "patch",
  path: "/treasury/settings",
  tags: TAGS,
  summary:
    "Replace the treasury parameters (needs settings:edit); `version` is the one read (0 when never saved; 409 stale_version if it moved).",
  middleware: [requireSession, requirePermission(PERMISSIONS.settings.edit)],
  request: {
    body: {
      content: { "application/json": { schema: updateTreasurySettingsBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("After the change", treasurySettingsDto),
    400: problemResponse("The body is not valid"),
    409: problemResponse("stale_version"),
    ...guardedResponses,
  },
});

const getLegalRoute = createRoute({
  method: "get",
  path: "/treasury/legal",
  tags: TAGS,
  summary: "The legal data printed on the treasury documents.",
  middleware: [requireSession, canRead],
  responses: {
    200: jsonResponse("The legal data", treasuryLegalDto),
    ...guardedResponses,
  },
});

const patchLegalRoute = createRoute({
  method: "patch",
  path: "/treasury/legal",
  tags: TAGS,
  summary:
    "Replace the legal data (needs settings:edit); an empty text clears the field.",
  middleware: [requireSession, requirePermission(PERMISSIONS.settings.edit)],
  request: {
    body: {
      content: { "application/json": { schema: updateTreasuryLegalBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("After the change", treasuryLegalDto),
    400: problemResponse("The body is not valid"),
    ...guardedResponses,
  },
});

const getCurrenciesRoute = createRoute({
  method: "get",
  path: "/treasury/currencies",
  tags: TAGS,
  summary:
    "The currencies the church can enable and the ones it has enabled (D-18).",
  middleware: [requireSession, canRead],
  responses: {
    200: jsonResponse("The currencies", treasuryCurrenciesDto),
    ...guardedResponses,
  },
});

const putCurrenciesRoute = createRoute({
  method: "put",
  path: "/treasury/currencies",
  tags: TAGS,
  summary:
    "Replace the enabled currencies (needs settings:edit); one with active accounts cannot be turned off (409 currency_in_use).",
  middleware: [requireSession, requirePermission(PERMISSIONS.settings.edit)],
  request: {
    body: {
      content: { "application/json": { schema: updateTreasuryCurrenciesBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("After the change", treasuryCurrenciesDto),
    400: problemResponse("The body is not valid"),
    409: problemResponse("currency_in_use"),
    ...guardedResponses,
  },
});

export const treasurySettingsRoutes = createRouter()
  .openapi(getSettingsRoute, async (c) =>
    c.json(
      await getTreasurySettings(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(patchSettingsRoute, async (c) =>
    c.json(
      await updateTreasurySettings(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(getLegalRoute, async (c) =>
    c.json(
      await getTreasuryLegal(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(patchLegalRoute, async (c) =>
    c.json(
      await updateTreasuryLegal(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(getCurrenciesRoute, async (c) =>
    c.json(
      await getTreasuryCurrencies(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(putCurrenciesRoute, async (c) =>
    c.json(
      await updateTreasuryCurrencies(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      200,
    ),
  );
