import {
  PERMISSIONS,
  purgeRetentionBody,
  purgeRetentionResultDto,
} from "@ancla/contracts";
import { createRoute } from "@hono/zod-openapi";
import { requireSession } from "../../core/auth";
import { requirePermission } from "../../core/authz";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import {
  guardedResponses,
  jsonResponse,
  problemResponse,
} from "../../core/openapi";
import { purgeRetention } from "./useCases";

const purgeRoute = createRoute({
  method: "post",
  path: "/treasury/retention/purge",
  tags: ["treasury"],
  summary:
    "Erase the entries dated before a day, with their revisions, votes and files (D-69). Refuses a day inside the retention period (`retention_not_elapsed`). Audited with what it deletes. API only: no screen offers it, and nobody holds the permission by default.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.treasuryRetention.purge),
  ],
  request: {
    body: {
      content: { "application/json": { schema: purgeRetentionBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("What was erased", purgeRetentionResultDto),
    409: problemResponse("retention_not_elapsed"),
    ...guardedResponses,
  },
});

export const treasuryRetentionRoutes = createRouter().openapi(
  purgeRoute,
  async (c) =>
    c.json(
      await purgeRetention(
        c.get("ctx") as AuthenticatedContext,
        c.req.valid("json"),
      ),
      200,
    ),
);
