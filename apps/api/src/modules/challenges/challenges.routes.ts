import {
  challengeDevotionalListDto,
  challengeDevotionalListItemDto,
  challengeDevotionalsQuery,
  challengeEditionDto,
  challengeEditionListDto,
  createChallengeDevotionalBody,
  createChallengeDevotionalResponse,
  createChallengeEditionBody,
  extendChallengeEditionBody,
  PERMISSIONS,
  type Permission,
  setActiveChallengeEditionBody,
  updateChallengeEditionBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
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
  createDevotional,
  createEdition,
  deleteDevotional,
  deleteEdition,
  extendEdition,
  getDevotional,
  listDevotionals,
  listEditions,
  setActiveEdition,
  updateEdition,
} from "./useCases";

const TAGS = ["challenges"];

const can = (permission: Permission) => [
  requireSession,
  requirePermission(permission),
];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const jsonBody = <T extends z.ZodType>(schema: T) => ({
  body: { content: { "application/json": { schema } }, required: true },
});

const listEditionsRoute = createRoute({
  method: "get",
  path: "/challenges/editions",
  tags: TAGS,
  summary: "The summer challenge editions (D-61), latest year first.",
  middleware: can(PERMISSIONS.challenges.view),
  responses: {
    200: jsonResponse("The editions", challengeEditionListDto),
    ...guardedResponses,
  },
});

const createEditionRoute = createRoute({
  method: "post",
  path: "/challenges/editions",
  tags: TAGS,
  summary: "Create an edition (inactive).",
  middleware: can(PERMISSIONS.challenges.create),
  request: jsonBody(createChallengeEditionBody),
  responses: {
    201: jsonResponse("The edition", challengeEditionDto),
    400: problemResponse("The body is not valid"),
    409: problemResponse("Another edition uses the year (edition_year_taken)"),
    ...guardedResponses,
  },
});

const updateEditionRoute = createRoute({
  method: "put",
  path: "/challenges/editions/{id}",
  tags: TAGS,
  summary: "Replace an edition (optimistic lock on `version`).",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(updateChallengeEditionBody) },
  responses: {
    200: jsonResponse("The edition", challengeEditionDto),
    400: problemResponse("The body is not valid"),
    404: problemResponse("Not found"),
    409: problemResponse("Stale version or year taken"),
    ...guardedResponses,
  },
});

const deleteEditionRoute = createRoute({
  method: "delete",
  path: "/challenges/editions/{id}",
  tags: TAGS,
  summary:
    "Delete an edition without devotionals (409 `edition_in_use` otherwise).",
  middleware: can(PERMISSIONS.challenges.delete),
  request: { params: idParams },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("Not found"),
    409: problemResponse("The edition has devotionals (edition_in_use)"),
    ...guardedResponses,
  },
});

const setActiveRoute = createRoute({
  method: "put",
  path: "/challenges/active-edition",
  tags: TAGS,
  summary:
    "Choose the edition the challenge site shows, or none with `null` (one active at a time).",
  middleware: can(PERMISSIONS.challenges.publish),
  request: jsonBody(setActiveChallengeEditionBody),
  responses: {
    200: jsonResponse("The editions after the change", challengeEditionListDto),
    404: problemResponse("The edition was not found"),
    409: problemResponse("Another activation won the race"),
    ...guardedResponses,
  },
});

const extendEditionRoute = createRoute({
  method: "post",
  path: "/challenges/editions/{id}/extend",
  tags: TAGS,
  summary:
    "Move the end date of an edition later (optimistic lock on `version`).",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(extendChallengeEditionBody) },
  responses: {
    200: jsonResponse("The edition", challengeEditionDto),
    400: problemResponse("The body is not valid"),
    404: problemResponse("Not found"),
    409: problemResponse("Stale version"),
    422: problemResponse(
      "The new end is not after the current one (end_not_later)",
    ),
    ...guardedResponses,
  },
});

const listDevotionalsRoute = createRoute({
  method: "get",
  path: "/challenges/devotionals",
  tags: TAGS,
  summary:
    "The devotionals of an edition, by day, with their live and working revision.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { query: challengeDevotionalsQuery },
  responses: {
    200: jsonResponse("The devotionals", challengeDevotionalListDto),
    ...guardedResponses,
  },
});

const getDevotionalRoute = createRoute({
  method: "get",
  path: "/challenges/devotionals/{id}",
  tags: TAGS,
  summary:
    "One devotional with its edition, kind, release moment and revisions.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams },
  responses: {
    200: jsonResponse("The devotional", challengeDevotionalListItemDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const createDevotionalRoute = createRoute({
  method: "post",
  path: "/challenges/devotionals",
  tags: TAGS,
  summary:
    "Create a devotional with a preloaded DRAFT (its title and the next day).",
  middleware: can(PERMISSIONS.challenges.create),
  request: jsonBody(createChallengeDevotionalBody),
  responses: {
    201: jsonResponse("The devotional", createChallengeDevotionalResponse),
    400: problemResponse("The body is not valid"),
    404: problemResponse("The edition was not found"),
    ...guardedResponses,
  },
});

const deleteDevotionalRoute = createRoute({
  method: "delete",
  path: "/challenges/devotionals/{id}",
  tags: TAGS,
  summary:
    "Delete a devotional that is not live (409 `devotional_live` otherwise).",
  middleware: can(PERMISSIONS.challenges.delete),
  request: { params: idParams },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("Not found"),
    409: problemResponse("The devotional is live (devotional_live)"),
    ...guardedResponses,
  },
});

export const challengesRoutes = createRouter()
  .openapi(listEditionsRoute, async (c) =>
    c.json(
      await listEditions(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(createEditionRoute, async (c) =>
    c.json(
      await createEdition(asAuthenticated(c.get("ctx")), c.req.valid("json")),
      201,
    ),
  )
  .openapi(updateEditionRoute, async (c) =>
    c.json(
      await updateEdition(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(deleteEditionRoute, async (c) => {
    await deleteEdition(asAuthenticated(c.get("ctx")), c.req.valid("param").id);
    return c.body(null, 204);
  })
  .openapi(extendEditionRoute, async (c) =>
    c.json(
      await extendEdition(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(setActiveRoute, async (c) =>
    c.json(
      await setActiveEdition(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(listDevotionalsRoute, async (c) =>
    c.json(
      await listDevotionals(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query").editionId,
      ),
      200,
    ),
  )
  .openapi(getDevotionalRoute, async (c) =>
    c.json(
      await getDevotional(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(createDevotionalRoute, async (c) =>
    c.json(
      await createDevotional(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(deleteDevotionalRoute, async (c) => {
    await deleteDevotional(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
    );
    return c.body(null, 204);
  });
