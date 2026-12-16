import {
  crmAddChallengeAdminBody,
  crmChurchDto,
  crmChurchListDto,
  crmChurchParams,
  PERMISSIONS,
  type Permission,
  updateCrmChurchBody,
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
import {
  addCrmChallengeAdmin,
  listCrmChurches,
  regenerateChurchCode,
  updateCrmChurch,
} from "./useCases";

/*
 * The churches of the challenge for the CRM (plan 1.15): the pastoral sees every church with its
 * code, hides one, regenerates a leaked code, edits the fair-play notice, and adds the first
 * Challenge Admin. Own router (and `AppType`) for TypeScript's instantiation depth limit.
 */

const TAGS = ["challenges"];
const can = (permission: Permission) => [
  requireSession,
  requirePermission(permission),
];
const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const listRoute = createRoute({
  method: "get",
  path: "/challenges/churches",
  tags: TAGS,
  summary: "Every church of the challenge, with its code and members.",
  middleware: can(PERMISSIONS.challenges.view),
  responses: {
    200: jsonResponse("The churches", crmChurchListDto),
    ...guardedResponses,
  },
});

const updateRoute = createRoute({
  method: "patch",
  path: "/challenges/churches/{id}",
  tags: TAGS,
  summary: "Renames a church, hides it, or edits its fair-play notice.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: {
    params: crmChurchParams,
    body: {
      required: true,
      content: { "application/json": { schema: updateCrmChurchBody } },
    },
  },
  responses: {
    200: jsonResponse("The church", crmChurchDto),
    404: problemResponse("No such church"),
    422: problemResponse("The host church cannot be hidden"),
    ...guardedResponses,
  },
});

const regenerateRoute = createRoute({
  method: "post",
  path: "/challenges/churches/{id}/regenerate-code",
  tags: TAGS,
  summary: "Gives the church a new code; the old one stops working.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: crmChurchParams },
  responses: {
    200: jsonResponse("The church", crmChurchDto),
    404: problemResponse("No such church"),
    ...guardedResponses,
  },
});

const addAdminRoute = createRoute({
  method: "post",
  path: "/challenges/churches/admins",
  tags: TAGS,
  summary: "Makes an existing account of the challenge a Challenge Admin.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: crmAddChallengeAdminBody } },
    },
  },
  responses: {
    204: { description: "Added" },
    404: problemResponse("No account has that email"),
    ...guardedResponses,
  },
});

export const challengeChurchesCrmRoutes = createRouter()
  .openapi(listRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(await listCrmChurches(ctx.organizationId), 200);
  })
  .openapi(addAdminRoute, async (c) => {
    await addCrmChallengeAdmin(
      asAuthenticated(c.get("ctx")),
      c.req.valid("json"),
    );
    return c.body(null, 204);
  })
  .openapi(updateRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    const church = await updateCrmChurch(
      ctx,
      c.req.valid("param").id,
      c.req.valid("json"),
    );
    return c.json(church, 200);
  })
  .openapi(regenerateRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(
      await regenerateChurchCode(ctx, c.req.valid("param").id),
      200,
    );
  });
