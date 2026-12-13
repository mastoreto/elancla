import {
  challengeParticipantListDto,
  challengeParticipantsQuery,
  challengeRankingDto,
  challengeRankingQuery,
  challengeStatsDto,
  challengeStatsQuery,
  flaggedAttemptsDto,
  flaggedAttemptsQuery,
  PERMISSIONS,
  type Permission,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import { auditSourceFrom } from "../../core/audit";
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
  deleteParticipant,
  getChallengeStats,
  listChallengeRanking,
  listFlaggedAttempts,
  listRegisteredParticipants,
} from "./useCases";

const TAGS = ["challenges"];
const can = (permission: Permission) => [
  requireSession,
  requirePermission(permission),
];
const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const listRoute = createRoute({
  method: "get",
  path: "/challenges/participants",
  tags: TAGS,
  summary: "Registered participants, for support (D-62). Each read is audited.",
  middleware: can(PERMISSIONS.challengeParticipants.view),
  request: { query: challengeParticipantsQuery },
  responses: {
    200: jsonResponse("The participants", challengeParticipantListDto),
    ...guardedResponses,
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/challenges/participants/{id}",
  tags: TAGS,
  summary: "Erases a participant with everything they did (Ley 18.331).",
  middleware: can(PERMISSIONS.challengeParticipants.delete),
  request: { params: z.object({ id: z.uuid() }) },
  responses: {
    204: { description: "Erased" },
    404: problemResponse("No such participant in this church"),
    ...guardedResponses,
  },
});

const statsRoute = createRoute({
  method: "get",
  path: "/challenges/stats",
  tags: TAGS,
  summary: "Usage totals of an edition, anonymous people included.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { query: challengeStatsQuery },
  responses: {
    200: jsonResponse("The totals", challengeStatsDto),
    ...guardedResponses,
  },
});

const rankingRoute = createRoute({
  method: "get",
  path: "/challenges/ranking",
  tags: TAGS,
  summary:
    "Points ranking of an edition (total or one week): every participant with a name or an email. Each read is audited.",
  middleware: can(PERMISSIONS.challengeParticipants.view),
  request: { query: challengeRankingQuery },
  responses: {
    200: jsonResponse("The ranking", challengeRankingDto),
    ...guardedResponses,
  },
});

const flaggedAttemptsRoute = createRoute({
  method: "get",
  path: "/challenges/quiz-attempts/flagged",
  tags: TAGS,
  summary:
    "The newest quiz attempts of an edition that look irregular, with who made them. Each read is audited.",
  middleware: can(PERMISSIONS.challengeParticipants.view),
  request: { query: flaggedAttemptsQuery },
  responses: {
    200: jsonResponse("The flagged attempts", flaggedAttemptsDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

export const challengeParticipantsCrmRoutes = createRouter()
  .openapi(listRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(
      await listRegisteredParticipants(ctx, c.req.valid("query")),
      200,
    );
  })
  .openapi(rankingRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(await listChallengeRanking(ctx, c.req.valid("query")), 200);
  })
  .openapi(flaggedAttemptsRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(
      await listFlaggedAttempts(ctx, c.req.valid("query").editionId),
      200,
    );
  })
  .openapi(deleteRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    await deleteParticipant({
      organizationId: ctx.organizationId,
      participantId: c.req.valid("param").id,
      source: auditSourceFrom(ctx, ctx.organizationId),
    });
    return c.body(null, 204);
  })
  .openapi(statsRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    const stats = await getChallengeStats(
      ctx.organizationId,
      c.req.valid("query").editionId,
      new Date(),
    );
    return c.json(stats, 200);
  });
