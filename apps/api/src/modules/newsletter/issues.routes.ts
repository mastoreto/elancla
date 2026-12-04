import {
  newsletterIssueDto,
  newsletterIssueListDto,
  newsletterPreviewDto,
  newsletterPreviewQuery,
  PERMISSIONS,
  sendNewsletterIssueBody,
  sendNewsletterIssueResponse,
  sendNewsletterTestBody,
  updateNewsletterIssueBody,
  upsertNewsletterIssueBody,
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
  createNewsletterIssue,
  deleteNewsletterIssue,
  getNewsletterIssue,
  listNewsletterIssues,
  previewNewsletterIssue,
  sendNewsletterIssue,
  sendNewsletterIssueTest,
  updateNewsletterIssue,
} from "./useCases";

const TAGS = ["newsletter"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const listRoute = createRoute({
  method: "get",
  path: "/content/newsletter/issues",
  tags: TAGS,
  summary: "List the issues (deleted ones excluded), newest first.",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.view)],
  responses: {
    200: jsonResponse("The issues", newsletterIssueListDto),
    ...guardedResponses,
  },
});

const getRoute = createRoute({
  method: "get",
  path: "/content/newsletter/issues/{id}",
  tags: TAGS,
  summary: "One issue with its texts, its posts and how many have received it.",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.view)],
  request: { params: idParams },
  responses: {
    200: jsonResponse("The issue", newsletterIssueDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/content/newsletter/issues",
  tags: TAGS,
  summary: "Create a draft with its texts per language and up to 6 posts.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.newsletter.create),
  ],
  request: {
    body: {
      content: { "application/json": { schema: upsertNewsletterIssueBody } },
      required: true,
    },
  },
  responses: {
    201: jsonResponse("Created", newsletterIssueDto),
    400: problemResponse(
      "The body is not valid, a language is not enabled or the default one is missing, or a post is not of this church (invalid_post)",
    ),
    ...guardedResponses,
  },
});

const patchRoute = createRoute({
  method: "patch",
  path: "/content/newsletter/issues/{id}",
  tags: TAGS,
  summary:
    "Replace a draft; `version` is the one read (409 stale_version if it moved, 409 issue_not_draft if it was already sent).",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.edit)],
  request: {
    params: idParams,
    body: {
      content: { "application/json": { schema: updateNewsletterIssueBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("After the change", newsletterIssueDto),
    400: problemResponse("The body is not valid, or invalid_post"),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or issue_not_draft"),
    ...guardedResponses,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/content/newsletter/issues/{id}",
  tags: TAGS,
  summary:
    "Delete a draft logically; one that was sent is history (409 issue_not_draft).",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.newsletter.delete),
  ],
  request: { params: idParams },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("Not found"),
    409: problemResponse("The issue is not a draft (issue_not_draft)"),
    ...guardedResponses,
  },
});

const previewRoute = createRoute({
  method: "get",
  path: "/content/newsletter/issues/{id}/preview",
  tags: TAGS,
  summary:
    "The subject and the HTML a subscriber of that language would get (to show in a sandboxed iframe).",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.edit)],
  request: { params: idParams, query: newsletterPreviewQuery },
  responses: {
    200: jsonResponse("The rendered email", newsletterPreviewDto),
    400: problemResponse("The language is not enabled"),
    404: problemResponse("Not found"),
    409: problemResponse(
      "The church has no public address (public_site_url_required)",
    ),
    422: problemResponse("A highlighted post is not live (post_not_live)"),
    ...guardedResponses,
  },
});

const testRoute = createRoute({
  method: "post",
  path: "/content/newsletter/issues/{id}/test",
  tags: TAGS,
  summary:
    "Mail the issue to the email of the session with `[Test]` in the subject. No delivery is recorded.",
  middleware: [requireSession, requirePermission(PERMISSIONS.newsletter.edit)],
  request: {
    params: idParams,
    body: {
      content: { "application/json": { schema: sendNewsletterTestBody } },
      required: true,
    },
  },
  responses: {
    204: { description: "Sent" },
    400: problemResponse("The language is not enabled"),
    404: problemResponse("Not found"),
    409: problemResponse(
      "The church has no public address (public_site_url_required)",
    ),
    422: problemResponse("A highlighted post is not live (post_not_live)"),
    ...guardedResponses,
  },
});

const sendRoute = createRoute({
  method: "post",
  path: "/content/newsletter/issues/{id}/send",
  tags: TAGS,
  summary:
    "Send the issue to the confirmed subscribers that do not have it yet, each in their language. Calling it again resumes a send that failed (only who is missing is mailed).",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.newsletter.publish),
  ],
  request: {
    params: idParams,
    body: {
      content: { "application/json": { schema: sendNewsletterIssueBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("What was sent", sendNewsletterIssueResponse),
    404: problemResponse("Not found"),
    409: problemResponse(
      "stale_version, issue_already_sent or public_site_url_required",
    ),
    422: problemResponse("A highlighted post is not live (post_not_live)"),
    ...guardedResponses,
  },
});

export const newsletterIssuesRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listNewsletterIssues(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(getRoute, async (c) =>
    c.json(
      await getNewsletterIssue(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createNewsletterIssue(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(patchRoute, async (c) =>
    c.json(
      await updateNewsletterIssue(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(deleteRoute, async (c) => {
    await deleteNewsletterIssue(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
    );
    return c.body(null, 204);
  })
  .openapi(previewRoute, async (c) =>
    c.json(
      await previewNewsletterIssue({
        organizationId: asAuthenticated(c.get("ctx")).organizationId,
        id: c.req.valid("param").id,
        locale: c.req.valid("query").locale,
      }),
      200,
    ),
  )
  .openapi(testRoute, async (c) => {
    await sendNewsletterIssueTest({
      ctx: asAuthenticated(c.get("ctx")),
      id: c.req.valid("param").id,
      locale: c.req.valid("json").locale,
    });
    return c.body(null, 204);
  })
  .openapi(sendRoute, async (c) =>
    c.json(
      await sendNewsletterIssue({
        ctx: asAuthenticated(c.get("ctx")),
        id: c.req.valid("param").id,
        body: c.req.valid("json"),
      }),
      200,
    ),
  );
