import {
  newsletterSubscriberDto,
  newsletterSubscriberListDto,
  newsletterSubscribersQuery,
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
  deleteNewsletterSubscriber,
  listNewsletterSubscribers,
  unsubscribeNewsletterSubscriber,
} from "./useCases";

const TAGS = ["newsletter"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const listRoute = createRoute({
  method: "get",
  path: "/content/newsletter/subscribers",
  tags: TAGS,
  summary:
    "List the subscribers (newest first), filtered by state or by a piece of the email, with the totals per state.",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.view)],
  request: { query: newsletterSubscribersQuery },
  responses: {
    200: jsonResponse("A page of subscribers", newsletterSubscriberListDto),
    400: problemResponse("The query is not valid"),
    ...guardedResponses,
  },
});

const unsubscribeRoute = createRoute({
  method: "post",
  path: "/content/newsletter/subscribers/{id}/unsubscribe",
  tags: TAGS,
  summary: "Take a subscriber off the list (audited). Already off is a no-op.",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.edit)],
  request: { params: idParams },
  responses: {
    200: jsonResponse("After the change", newsletterSubscriberDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/content/newsletter/subscribers/{id}",
  tags: TAGS,
  summary:
    "Erase a subscriber (right to erasure): the row and its deliveries are deleted; the audit trail keeps only the id.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.newsletter.delete),
  ],
  request: { params: idParams },
  responses: {
    204: { description: "Erased" },
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

export const newsletterSubscribersRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listNewsletterSubscribers(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query"),
      ),
      200,
    ),
  )
  .openapi(unsubscribeRoute, async (c) =>
    c.json(
      await unsubscribeNewsletterSubscriber(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(deleteRoute, async (c) => {
    await deleteNewsletterSubscriber(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
    );
    return c.body(null, 204);
  });
