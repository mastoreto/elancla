import {
  createOpenQuestionBody,
  openAnswersDto,
  openAnswersQuery,
  openQuestionDto,
  openQuestionListDto,
  openQuestionsSettingsBody,
  openQuestionsSettingsDto,
  PERMISSIONS,
  type Permission,
  proposeOpenQuestionsBody,
  proposeOpenQuestionsResponse,
  setOpenQuestionStatusBody,
  updateOpenQuestionBody,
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
  createOpenQuestion,
  getOpenQuestionsSettings,
  listOpenAnswers,
  listOpenQuestions,
  proposeOpenQuestions,
  setOpenQuestionStatus,
  updateOpenQuestion,
  updateOpenQuestionsSettings,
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

const PROPOSE_ERRORS = {
  422: problemResponse(
    "The day has no text or passage (question_context_missing, passage_text_missing)",
  ),
  503: problemResponse(
    "The provider is not set up or failed (question_generator_not_configured, question_generation_failed)",
  ),
};

const getSettingsRoute = createRoute({
  method: "get",
  path: "/challenges/open-questions/settings",
  tags: TAGS,
  summary:
    "Whether open questions are served to participants (off by default).",
  middleware: can(PERMISSIONS.challenges.view),
  responses: {
    200: jsonResponse("The setting", openQuestionsSettingsDto),
    ...guardedResponses,
  },
});

const putSettingsRoute = createRoute({
  method: "put",
  path: "/challenges/open-questions/settings",
  tags: TAGS,
  summary: "Turn the serving of open questions on or off.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: jsonBody(openQuestionsSettingsBody),
  responses: {
    200: jsonResponse("The saved setting", openQuestionsSettingsDto),
    ...guardedResponses,
  },
});

const listRoute = createRoute({
  method: "get",
  path: "/challenges/devotionals/{id}/open-questions",
  tags: TAGS,
  summary: "The open questions of a day with their reference answers.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams },
  responses: {
    200: jsonResponse("The open questions", openQuestionListDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/challenges/devotionals/{id}/open-questions",
  tags: TAGS,
  summary:
    "Write an open question and its reference answer; it is approved at once.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(createOpenQuestionBody) },
  responses: {
    200: jsonResponse("The question", openQuestionDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const proposeRoute = createRoute({
  method: "post",
  path: "/challenges/devotionals/{id}/open-questions/propose",
  tags: TAGS,
  summary:
    "Ask the AI to propose open questions with their reference answers; they wait for approval.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(proposeOpenQuestionsBody) },
  responses: {
    200: jsonResponse(
      "What was proposed and the list",
      proposeOpenQuestionsResponse,
    ),
    404: problemResponse("Not found"),
    ...PROPOSE_ERRORS,
    ...guardedResponses,
  },
});

const updateRoute = createRoute({
  method: "put",
  path: "/challenges/open-questions/{id}",
  tags: TAGS,
  summary: "Edit the text and the reference answer of an open question.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(updateOpenQuestionBody) },
  responses: {
    200: jsonResponse("The question", openQuestionDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const statusRoute = createRoute({
  method: "put",
  path: "/challenges/open-questions/{id}/status",
  tags: TAGS,
  summary: "Approve, discard or send back to review one open question.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(setOpenQuestionStatusBody) },
  responses: {
    200: jsonResponse("The question", openQuestionDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const answersRoute = createRoute({
  method: "get",
  path: "/challenges/editions/{id}/open-answers",
  tags: TAGS,
  summary:
    "The written answers of an edition with how they were graded, newest first (audited: they name people).",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams, query: openAnswersQuery },
  responses: {
    200: jsonResponse("The answers", openAnswersDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

export const challengeOpenQuestionsRoutes = createRouter()
  .openapi(getSettingsRoute, async (c) =>
    c.json(
      await getOpenQuestionsSettings(
        asAuthenticated(c.get("ctx")).organizationId,
      ),
      200,
    ),
  )
  .openapi(putSettingsRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(
      await updateOpenQuestionsSettings(
        auditSourceFrom(ctx, ctx.organizationId),
        ctx.organizationId,
        c.req.valid("json"),
      ),
      200,
    );
  })
  .openapi(listRoute, async (c) =>
    c.json(
      await listOpenQuestions(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createOpenQuestion(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(proposeRoute, async (c) =>
    c.json(
      await proposeOpenQuestions(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(updateRoute, async (c) =>
    c.json(
      await updateOpenQuestion(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(statusRoute, async (c) =>
    c.json(
      await setOpenQuestionStatus(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(answersRoute, async (c) =>
    c.json(
      await listOpenAnswers(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("query").pending,
      ),
      200,
    ),
  );
