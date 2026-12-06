import {
  createPostResponse,
  PERMISSIONS,
  postListDto,
  postOptionsDto,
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
import { createPost, deletePost, getPostOptions, listPosts } from "./useCases";

const TAGS = ["blog"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const listRoute = createRoute({
  method: "get",
  path: "/content/posts",
  tags: TAGS,
  summary:
    "List the posts the user may see, with their live and working revisions, category, author and views.",
  middleware: [requireSession, requirePermission(PERMISSIONS.blogPosts.view)],
  responses: {
    200: jsonResponse("The posts, newest first", postListDto),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/content/posts",
  tags: TAGS,
  summary:
    "Create an empty post; its content goes through /editorial/blog-post/{id}/draft.",
  middleware: [requireSession, requirePermission(PERMISSIONS.blogPosts.create)],
  responses: {
    201: jsonResponse("The post created", createPostResponse),
    ...guardedResponses,
  },
});

const optionsRoute = createRoute({
  method: "get",
  path: "/content/posts/{id}/options",
  tags: TAGS,
  summary: "The authors and related posts the editor of a post may point at.",
  middleware: [requireSession, requirePermission(PERMISSIONS.blogPosts.view)],
  request: { params: z.object({ id: z.uuid() }) },
  responses: {
    200: jsonResponse("The options", postOptionsDto),
    404: problemResponse("The post was not found"),
    ...guardedResponses,
  },
});

const deleteRouteDef = createRoute({
  method: "delete",
  path: "/content/posts/{id}",
  tags: TAGS,
  summary:
    "Delete a post that never went live; a published or paused one is refused (`post_live`).",
  middleware: [requireSession, requirePermission(PERMISSIONS.blogPosts.delete)],
  request: { params: z.object({ id: z.uuid() }) },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("The post was not found"),
    409: problemResponse("The post has a live revision (post_live)"),
    ...guardedResponses,
  },
});

export const postsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(await listPosts(asAuthenticated(c.get("ctx"))), 200),
  )
  .openapi(optionsRoute, async (c) =>
    c.json(
      await getPostOptions(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(await createPost(asAuthenticated(c.get("ctx"))), 201),
  )
  .openapi(deleteRouteDef, async (c) => {
    await deletePost(asAuthenticated(c.get("ctx")), c.req.valid("param").id);
    return c.body(null, 204);
  });
