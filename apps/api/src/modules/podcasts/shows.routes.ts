import {
  PERMISSIONS,
  podcastShowDto,
  podcastShowListDto,
  updatePodcastShowBody,
  upsertPodcastShowBody,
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
  createPodcastShow,
  deletePodcastShow,
  listPodcastShows,
  updatePodcastShow,
} from "./useCases";

const TAGS = ["podcasts"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const listRoute = createRoute({
  method: "get",
  path: "/content/podcasts/shows",
  tags: TAGS,
  summary:
    "List the shows (deleted ones excluded) with their hosts and episode count.",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.view)],
  responses: {
    200: jsonResponse("The shows", podcastShowListDto),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/content/podcasts/shows",
  tags: TAGS,
  summary: "Create a show with its translations and hosts.",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.edit)],
  request: {
    body: {
      content: { "application/json": { schema: upsertPodcastShowBody } },
      required: true,
    },
  },
  responses: {
    201: jsonResponse("Created", podcastShowDto),
    400: problemResponse(
      "The body is not valid, a language is not enabled, the cover is not valid (invalid_media) or a host lacks the podcast host role (invalid_host)",
    ),
    409: problemResponse("A slug is already in use (slug_taken)"),
    ...guardedResponses,
  },
});

const patchRoute = createRoute({
  method: "patch",
  path: "/content/podcasts/shows/{id}",
  tags: TAGS,
  summary:
    "Replace the show; `version` is the one read (409 stale_version if it moved).",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.edit)],
  request: {
    params: idParams,
    body: {
      content: { "application/json": { schema: updatePodcastShowBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("After the change", podcastShowDto),
    400: problemResponse(
      "The body is not valid, a language is not enabled, the cover is not valid (invalid_media) or a host lacks the podcast host role (invalid_host)",
    ),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or slug_taken"),
    ...guardedResponses,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/content/podcasts/shows/{id}",
  tags: TAGS,
  summary: "Delete logically; refused while it has episodes (show_in_use).",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.edit)],
  request: { params: idParams },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("Not found"),
    409: problemResponse("The show has episodes (show_in_use)"),
    ...guardedResponses,
  },
});

export const podcastShowsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listPodcastShows(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createPodcastShow(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(patchRoute, async (c) =>
    c.json(
      await updatePodcastShow(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(deleteRoute, async (c) => {
    await deletePodcastShow(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
    );
    return c.body(null, 204);
  });
