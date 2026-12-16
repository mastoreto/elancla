import {
  addAdminBody,
  adminAttemptParams,
  adminChurchParams,
  adminContextDto,
  adminMembersDto,
  adminParticipantParams,
  adminPenaltiesDto,
  adminRankingDto,
  adminScopeQuery,
  churchCodeParams,
  churchMeDto,
  churchPreviewDto,
  createChurchBody,
  fairPlaySettingsDto,
  joinChurchBody,
  updateFairPlayBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { AppEnv } from "../../core/context";
import { createRouter } from "../../core/createApp";
import { rateLimit } from "../../core/http";
import { jsonResponse, problemResponse } from "../../core/openapi";
import { anonymousAuditSource } from "../newsletter";
import { requireChallengeSiteKey } from "../public";
import {
  participantOf,
  requireChurchesEnabled,
  requireParticipant,
  trustChallengeClientIp,
} from "./guards";
import {
  addChallengeAdmin,
  createChurch,
  forgivePenalty,
  getAdminContext,
  getAdminRanking,
  getFairPlaySettings,
  getMyChurch,
  joinChurch,
  leaveChurch,
  listAdminPenalties,
  listChallengeAdmins,
  previewChurch,
  removeChallengeAdmin,
  updateFairPlaySettings,
} from "./useCases";

/*
 * Churches of the challenge and the in-app administration (plan 1.15), under the participant API
 * (D-62, D-63): the CHALLENGE site key plus the participant's device token. Mounted apart from the
 * main participant router for TypeScript's instantiation depth limit.
 */

const TAGS = ["challenge-churches"];
const BASE = "/{churchSlug}/challenge/participants";
const churchParams = z.object({ churchSlug: z.string() });
const TEN_MINUTES = 600;
const ONE_DAY = 86_400;

const WRITE_LIMIT = {
  name: "challenge-church-write",
  max: 120,
  windowSeconds: TEN_MINUTES,
};
const PREVIEW_LIMIT = {
  name: "challenge-church-preview",
  max: 30,
  windowSeconds: TEN_MINUTES,
};
// A church is created once in a blue moon: three per address per day.
const CREATE_LIMIT = {
  name: "challenge-church-create",
  max: 3,
  windowSeconds: ONE_DAY,
};
const READ_LIMIT = {
  name: "challenge-church-admin-read",
  max: 120,
  windowSeconds: TEN_MINUTES,
};

type Limit = typeof WRITE_LIMIT;
const participant = (limit: Limit) => [
  requireChallengeSiteKey,
  trustChallengeClientIp,
  requireChurchesEnabled,
  rateLimit(limit),
  requireParticipant,
];

const json = <T extends z.ZodType>(schema: T) => ({
  body: { required: true, content: { "application/json": { schema } } },
});

const unauthorized = {
  401: problemResponse(
    "The site key or the participant token is missing or invalid",
  ),
};
const disabled = { 404: problemResponse("Churches are switched off") };
const notAdmin = {
  403: problemResponse("The participant does not administer that (not_admin)"),
};

const orgOf = (c: Context<AppEnv>): string =>
  c.get("ctx").organizationId as string;

const previewRoute = createRoute({
  method: "get",
  path: `${BASE}/churches/{code}`,
  tags: TAGS,
  summary:
    "Name and city of the church behind a code, to confirm before joining.",
  middleware: participant(PREVIEW_LIMIT),
  request: { params: churchParams.extend(churchCodeParams.shape) },
  responses: {
    200: jsonResponse("The church", churchPreviewDto),
    404: problemResponse("No church has that code (church_not_found)"),
    ...unauthorized,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: `${BASE}/churches`,
  tags: TAGS,
  summary:
    "Registers a church; the creator joins it and administers it. Needs an account. 409 when a church already exists at that address.",
  middleware: participant(CREATE_LIMIT),
  request: { params: churchParams, ...json(createChurchBody) },
  responses: {
    201: jsonResponse("The church of the participant", churchMeDto),
    400: problemResponse("The body is not valid"),
    403: problemResponse("The participant has no account (account_required)"),
    409: problemResponse("A church already exists there (church_exists)"),
    429: problemResponse("Too many churches created"),
    ...disabled,
    ...unauthorized,
  },
});

const meChurchRoute = createRoute({
  method: "get",
  path: `${BASE}/me/church`,
  tags: TAGS,
  summary: "The participant's church (with its code) and what they administer.",
  middleware: participant(READ_LIMIT),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The church", churchMeDto),
    ...disabled,
    ...unauthorized,
  },
});

const joinRoute = createRoute({
  method: "put",
  path: `${BASE}/me/church`,
  tags: TAGS,
  summary:
    "Joins the church of a code, no account needed. Changing church is only possible during the first week of the edition.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(joinChurchBody) },
  responses: {
    200: jsonResponse("The church", churchMeDto),
    403: problemResponse(
      "The period to change church is over (church_change_closed)",
    ),
    404: problemResponse("No church has that code (church_not_found)"),
    ...unauthorized,
  },
});

const leaveRoute = createRoute({
  method: "delete",
  path: `${BASE}/me/church`,
  tags: TAGS,
  summary: "Leaves the church: the person stops counting in its ranking.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("No church any more", churchMeDto),
    ...disabled,
    ...unauthorized,
  },
});

const adminContextRoute = createRoute({
  method: "get",
  path: `${BASE}/admin`,
  tags: TAGS,
  summary:
    "What the participant administers; 403 when they are no administrator.",
  middleware: participant(READ_LIMIT),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The scope", adminContextDto),
    ...notAdmin,
    ...disabled,
    ...unauthorized,
  },
});

const adminRankingRoute = createRoute({
  method: "get",
  path: `${BASE}/admin/ranking`,
  tags: TAGS,
  summary:
    "The detailed ranking of the churches the administrator sees: points per day, quizzes, leaves and last visit. Names or masked emails only.",
  middleware: participant(READ_LIMIT),
  request: { params: churchParams, query: adminScopeQuery },
  responses: {
    200: jsonResponse("The ranking", adminRankingDto),
    ...notAdmin,
    ...disabled,
    ...unauthorized,
  },
});

const adminPenaltiesRoute = createRoute({
  method: "get",
  path: `${BASE}/admin/penalties`,
  tags: TAGS,
  summary: "Quizzes with leaves or a flag in the administrator's churches.",
  middleware: participant(READ_LIMIT),
  request: { params: churchParams, query: adminScopeQuery },
  responses: {
    200: jsonResponse("The penalties", adminPenaltiesDto),
    ...notAdmin,
    ...disabled,
    ...unauthorized,
  },
});

const forgiveRoute = createRoute({
  method: "post",
  path: `${BASE}/admin/penalties/{attemptId}/forgive`,
  tags: TAGS,
  summary: "Forgives the leaves of a quiz: they stop costing points.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams.extend(adminAttemptParams.shape) },
  responses: {
    204: { description: "Forgiven" },
    404: problemResponse("No such attempt in the administrator's churches"),
    ...notAdmin,
    ...unauthorized,
  },
});

const fairPlayGetRoute = createRoute({
  method: "get",
  path: `${BASE}/admin/churches/{churchId}/fair-play`,
  tags: TAGS,
  summary: "The fair-play notice settings of a church.",
  middleware: participant(READ_LIMIT),
  request: { params: churchParams.extend(adminChurchParams.shape) },
  responses: {
    200: jsonResponse("The settings", fairPlaySettingsDto),
    ...notAdmin,
    ...disabled,
    ...unauthorized,
  },
});

const fairPlayPutRoute = createRoute({
  method: "put",
  path: `${BASE}/admin/churches/{churchId}/fair-play`,
  tags: TAGS,
  summary:
    "Sets whether the fair-play notice shows and its text by language; blank = the default text.",
  middleware: participant(WRITE_LIMIT),
  request: {
    params: churchParams.extend(adminChurchParams.shape),
    ...json(updateFairPlayBody),
  },
  responses: {
    200: jsonResponse("The settings", fairPlaySettingsDto),
    400: problemResponse("The body is not valid"),
    ...notAdmin,
    ...disabled,
    ...unauthorized,
  },
});

const adminsListRoute = createRoute({
  method: "get",
  path: `${BASE}/admin/admins`,
  tags: TAGS,
  summary: "The administrators the caller can manage.",
  middleware: participant(READ_LIMIT),
  request: { params: churchParams },
  responses: {
    200: jsonResponse("The administrators", adminMembersDto),
    ...notAdmin,
    ...disabled,
    ...unauthorized,
  },
});

const adminsAddRoute = createRoute({
  method: "post",
  path: `${BASE}/admin/admins`,
  tags: TAGS,
  summary: "Adds an administrator by the email of an existing account.",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams, ...json(addAdminBody) },
  responses: {
    204: { description: "Added" },
    400: problemResponse("The person is not in that church"),
    404: problemResponse("No account has that email"),
    ...notAdmin,
    ...unauthorized,
  },
});

const adminsRemoveRoute = createRoute({
  method: "delete",
  path: `${BASE}/admin/admins/{participantId}`,
  tags: TAGS,
  summary: "Removes an administrator (never oneself).",
  middleware: participant(WRITE_LIMIT),
  request: { params: churchParams.extend(adminParticipantParams.shape) },
  responses: {
    204: { description: "Removed" },
    404: problemResponse("No such administrator in the caller's scope"),
    ...notAdmin,
    ...unauthorized,
  },
});

export const challengeChurchesRoutes = createRouter()
  .openapi(previewRoute, async (c) => {
    const preview = await previewChurch({
      organizationId: orgOf(c),
      code: c.req.valid("param").code,
    });
    return c.json(preview, 200);
  })
  .openapi(createRouteDef, async (c) => {
    const me = await createChurch({
      organizationId: orgOf(c),
      participant: participantOf(c).participant,
      body: c.req.valid("json"),
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
      now: new Date(),
    });
    return c.json(me, 201);
  })
  .openapi(meChurchRoute, async (c) =>
    c.json(await getMyChurch(participantOf(c).participant.id), 200),
  )
  .openapi(joinRoute, async (c) => {
    const me = await joinChurch({
      organizationId: orgOf(c),
      participant: participantOf(c).participant,
      code: c.req.valid("json").code,
      now: new Date(),
    });
    return c.json(me, 200);
  })
  .openapi(leaveRoute, async (c) => {
    const me = await leaveChurch({
      participantId: participantOf(c).participant.id,
      now: new Date(),
    });
    return c.json(me, 200);
  })
  .openapi(adminContextRoute, async (c) =>
    c.json(
      await getAdminContext({
        organizationId: orgOf(c),
        participantId: participantOf(c).participant.id,
      }),
      200,
    ),
  )
  .openapi(adminRankingRoute, async (c) =>
    c.json(
      await getAdminRanking({
        organizationId: orgOf(c),
        participantId: participantOf(c).participant.id,
        churchId: c.req.valid("query").churchId,
      }),
      200,
    ),
  )
  .openapi(adminPenaltiesRoute, async (c) =>
    c.json(
      await listAdminPenalties({
        organizationId: orgOf(c),
        participantId: participantOf(c).participant.id,
        churchId: c.req.valid("query").churchId,
      }),
      200,
    ),
  )
  .openapi(forgiveRoute, async (c) => {
    await forgivePenalty({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      attemptId: c.req.valid("param").attemptId,
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
      now: new Date(),
    });
    return c.body(null, 204);
  })
  .openapi(fairPlayGetRoute, async (c) =>
    c.json(
      await getFairPlaySettings({
        organizationId: orgOf(c),
        participantId: participantOf(c).participant.id,
        churchId: c.req.valid("param").churchId,
      }),
      200,
    ),
  )
  .openapi(fairPlayPutRoute, async (c) =>
    c.json(
      await updateFairPlaySettings({
        organizationId: orgOf(c),
        participantId: participantOf(c).participant.id,
        churchId: c.req.valid("param").churchId,
        body: c.req.valid("json"),
        source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
      }),
      200,
    ),
  )
  .openapi(adminsListRoute, async (c) =>
    c.json(
      await listChallengeAdmins({
        organizationId: orgOf(c),
        participantId: participantOf(c).participant.id,
      }),
      200,
    ),
  )
  .openapi(adminsAddRoute, async (c) => {
    await addChallengeAdmin({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      body: c.req.valid("json"),
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
    });
    return c.body(null, 204);
  })
  .openapi(adminsRemoveRoute, async (c) => {
    await removeChallengeAdmin({
      organizationId: orgOf(c),
      participantId: participantOf(c).participant.id,
      targetId: c.req.valid("param").participantId,
      source: anonymousAuditSource(c.req.raw.headers, orgOf(c)),
    });
    return c.body(null, 204);
  });
