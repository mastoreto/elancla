import {
  createEpisodeBody,
  createEpisodeResponse,
  episodeLinksBody,
  PERMISSIONS,
  podcastEpisodeListDto,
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
  createPodcastEpisode,
  deletePodcastEpisode,
  listPodcastEpisodes,
  updateEpisodeLinks,
} from "./useCases";

const TAGS = ["podcasts"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const listRoute = createRoute({
  method: "get",
  path: "/content/podcasts/episodes",
  tags: TAGS,
  summary:
    "List the episodes with their live and working revisions, show and platform links (views included).",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.view)],
  responses: {
    200: jsonResponse(
      "The episodes, latest published first",
      podcastEpisodeListDto,
    ),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/content/podcasts/episodes",
  tags: TAGS,
  summary:
    "Create an episode of a show. With a pasted video: the episode, its YouTube link and a preloaded DRAFT, all or nothing. Without one: an episode with no YouTube, for manual links.",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.create)],
  request: {
    body: {
      content: { "application/json": { schema: createEpisodeBody } },
      required: true,
    },
  },
  responses: {
    201: jsonResponse("The episode created", createEpisodeResponse),
    400: problemResponse(
      "The body is not valid or the show does not exist (invalid_show)",
    ),
    404: problemResponse("The video does not exist (video_not_found)"),
    409: problemResponse("The video is already linked (video_already_linked)"),
    422: problemResponse(
      "Not a video link (invalid_video_id) or the video is private (video_private)",
    ),
    503: problemResponse("No video platform to ask (platform_unavailable)"),
    ...guardedResponses,
  },
});

const linksRoute = createRoute({
  method: "put",
  path: "/content/podcasts/episodes/{id}/links",
  tags: TAGS,
  summary:
    "Replace the manual links (Spotify, Apple Podcasts) of the episode; an empty list removes them. The YouTube link is not edited here.",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.edit)],
  request: {
    params: idParams,
    body: {
      content: { "application/json": { schema: episodeLinksBody } },
      required: true,
    },
  },
  responses: {
    204: { description: "Replaced" },
    400: problemResponse(
      "The body is not valid, or a link is not an https URL of its platform",
    ),
    404: problemResponse("Not found"),
    409: problemResponse("Another episode holds the link (link_already_used)"),
    ...guardedResponses,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/content/podcasts/episodes/{id}",
  tags: TAGS,
  summary:
    "Delete an episode that is not live, with its links; a published or paused one is refused (`episode_live`).",
  middleware: [requireSession, requirePermission(PERMISSIONS.podcasts.delete)],
  request: { params: idParams },
  responses: {
    204: { description: "Deleted" },
    404: problemResponse("Not found"),
    409: problemResponse("The episode has a live revision (episode_live)"),
    ...guardedResponses,
  },
});

export const podcastEpisodesRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listPodcastEpisodes(asAuthenticated(c.get("ctx")).organizationId),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createPodcastEpisode(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(linksRoute, async (c) => {
    await updateEpisodeLinks(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
      c.req.valid("json"),
    );
    return c.body(null, 204);
  })
  .openapi(deleteRoute, async (c) => {
    await deletePodcastEpisode(
      asAuthenticated(c.get("ctx")),
      c.req.valid("param").id,
    );
    return c.body(null, 204);
  });
