import {
  announcementListDto,
  createAnnouncementBody,
  createAnnouncementResponse,
  PERMISSIONS,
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
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
} from "./useCases";

const TAGS = ["announcements"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const listRoute = createRoute({
  method: "get",
  path: "/content/announcements",
  tags: TAGS,
  summary:
    "List the announcements with their effective status (draft, in review, paused, scheduled, active, expired), period, priority and title in the default language.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.announcements.view),
  ],
  responses: {
    200: jsonResponse(
      "The announcements, latest start first",
      announcementListDto,
    ),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/content/announcements",
  tags: TAGS,
  summary:
    "Create an announcement with a preloaded DRAFT (the title in the default language, a period of 30 days from now), all or nothing.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.announcements.create),
  ],
  request: {
    body: {
      content: { "application/json": { schema: createAnnouncementBody } },
      required: true,
    },
  },
  responses: {
    201: jsonResponse("The announcement created", createAnnouncementResponse),
    400: problemResponse("The body is not valid"),
    ...guardedResponses,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/content/announcements/{id}",
  tags: TAGS,
  summary:
    "Delete an announcement that is not live; a published or paused one is refused (`announcement_live`).",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.announcements.delete),
  ],
  request: { params: idParams },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("Not found"),
    409: problemResponse(
      "The announcement has a live revision (announcement_live)",
    ),
    ...guardedResponses,
  },
});

export const announcementsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listAnnouncements(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createAnnouncement(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(deleteRoute, async (c) => {
    await deleteAnnouncement(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
    );
    return c.body(null, 204);
  });
