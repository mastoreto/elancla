import {
  createPasswordBody,
  meDto,
  mePermissionsDto,
  summaryLayoutBody,
  summaryLayoutDto,
} from "@ancla/contracts";
import { createRoute } from "@hono/zod-openapi";
import {
  allowAnySession,
  requireFreshSession,
  requireSession,
} from "../../core/auth";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import { jsonResponse, problemResponse } from "../../core/openapi";
import {
  createPassword,
  getMe,
  getMyPermissions,
  getSummaryLayout,
  updateSummaryLayout,
} from "./useCases";

const getMeRoute = createRoute({
  method: "get",
  path: "/me",
  tags: ["me"],
  summary: "The authenticated user.",
  middleware: [requireSession],
  responses: {
    200: {
      description: "Current user",
      content: { "application/json": { schema: meDto } },
    },
    401: problemResponse("No valid session"),
  },
});

const getMyPermissionsRoute = createRoute({
  method: "get",
  path: "/me/permissions",
  tags: ["me"],
  summary: "What the authenticated user may do, merged across their roles.",
  middleware: [allowAnySession],
  responses: {
    200: jsonResponse("Roles, grants and ministries", mePermissionsDto),
    401: problemResponse("No valid session"),
  },
});

const createPasswordRoute = createRoute({
  method: "post",
  path: "/me/password",
  tags: ["me"],
  summary:
    "Create the first password of an account that signed up with Google.",
  middleware: [requireSession, requireFreshSession],
  request: {
    body: {
      content: { "application/json": { schema: createPasswordBody } },
      required: true,
    },
  },
  responses: {
    204: { description: "Password created" },
    401: problemResponse("No valid session"),
    403: problemResponse("The session is too old: sign in again"),
    409: problemResponse("The account already has a password"),
  },
});

const getSummaryLayoutRoute = createRoute({
  method: "get",
  path: "/me/summary-layout",
  tags: ["me"],
  summary: "How the authenticated user arranged their summary.",
  middleware: [allowAnySession],
  responses: {
    200: jsonResponse("Order and locked items", summaryLayoutDto),
    401: problemResponse("No valid session"),
  },
});

const updateSummaryLayoutRoute = createRoute({
  method: "put",
  path: "/me/summary-layout",
  tags: ["me"],
  summary: "Save how the authenticated user arranged their summary.",
  middleware: [allowAnySession],
  request: {
    body: {
      content: { "application/json": { schema: summaryLayoutBody } },
      required: true,
    },
  },
  responses: {
    204: { description: "Saved" },
    400: problemResponse("Unknown or repeated items"),
    401: problemResponse("No valid session"),
  },
});

export const meRoutes = createRouter()
  // requireSession guarantees user and organization.
  .openapi(getMeRoute, async (c) =>
    c.json(await getMe(c.get("ctx") as AuthenticatedContext), 200),
  )
  .openapi(getMyPermissionsRoute, (c) =>
    c.json(getMyPermissions(c.get("ctx") as AuthenticatedContext), 200),
  )
  .openapi(getSummaryLayoutRoute, async (c) => {
    const { user } = c.get("ctx") as AuthenticatedContext;
    return c.json(await getSummaryLayout(user.id), 200);
  })
  .openapi(updateSummaryLayoutRoute, async (c) => {
    const { user } = c.get("ctx") as AuthenticatedContext;
    await updateSummaryLayout(user.id, c.req.valid("json"));
    return c.body(null, 204);
  })
  .openapi(createPasswordRoute, async (c) => {
    await createPassword({
      ctx: c.get("ctx") as AuthenticatedContext,
      body: c.req.valid("json"),
      headers: c.req.raw.headers,
    });
    return c.body(null, 204);
  });
