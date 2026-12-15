import {
  approveLevelBody,
  approveLevelResponse,
  challengeQuestionBankDto,
  challengeQuestionDto,
  collectQuestionsResponse,
  editionQuestionRepetitionDto,
  editionQuestionsDto,
  generateEditionQuestionsResponse,
  generateQuestionsBody,
  generateQuestionsResponse,
  hardQuestionsDto,
  PERMISSIONS,
  type Permission,
  questionGuideBody,
  questionGuideDto,
  setQuestionStatusBody,
  updateChallengeQuestionBody,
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
import { findQuestionGuide } from "./data";
import {
  approveLevelQuestions,
  collectQuestionBatches,
  enqueueEditionQuestions,
  generateDayQuestions,
  getEditionQuestions,
  getEditionRepetition,
  getHardestQuestions,
  listQuestionBank,
  setQuestionStatus,
  updateQuestion,
  updateQuestionGuide,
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

const GENERATION_ERRORS = {
  422: problemResponse(
    "The day has no text or passage (question_context_missing, passage_text_missing)",
  ),
  503: problemResponse(
    "The provider is not set up or failed (question_generator_not_configured, question_generation_failed)",
  ),
};

const listBankRoute = createRoute({
  method: "get",
  path: "/challenges/devotionals/{id}/questions",
  tags: TAGS,
  summary: "The question bank of a day, by level, with the approved counts.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams },
  responses: {
    200: jsonResponse("The bank", challengeQuestionBankDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const generateDayRoute = createRoute({
  method: "post",
  path: "/challenges/devotionals/{id}/questions/generate",
  tags: TAGS,
  summary:
    "Generate the questions of a day now: 25 per level, or what each level is missing up to 25.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(generateQuestionsBody) },
  responses: {
    200: jsonResponse("What was kept and the bank", generateQuestionsResponse),
    404: problemResponse("Not found"),
    ...GENERATION_ERRORS,
    ...guardedResponses,
  },
});

const approveLevelRoute = createRoute({
  method: "post",
  path: "/challenges/devotionals/{id}/questions/approve-level",
  tags: TAGS,
  summary: "Approve every pending question of a level of a day.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(approveLevelBody) },
  responses: {
    200: jsonResponse("How many were approved", approveLevelResponse),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const updateQuestionRoute = createRoute({
  method: "put",
  path: "/challenges/questions/{id}",
  tags: TAGS,
  summary: "Edit the text of a question (its status does not change).",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(updateChallengeQuestionBody) },
  responses: {
    200: jsonResponse("The question", challengeQuestionDto),
    400: problemResponse("The body is not valid"),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const setStatusRoute = createRoute({
  method: "put",
  path: "/challenges/questions/{id}/status",
  tags: TAGS,
  summary: "Approve, discard or send back to review one question.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams, ...jsonBody(setQuestionStatusBody) },
  responses: {
    200: jsonResponse("The question", challengeQuestionDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const editionQuestionsRoute = createRoute({
  method: "get",
  path: "/challenges/editions/{id}/questions",
  tags: TAGS,
  summary:
    "How far the question bank of an edition is: per day and its batches.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams },
  responses: {
    200: jsonResponse("The overview", editionQuestionsDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const editionRepetitionRoute = createRoute({
  method: "get",
  path: "/challenges/editions/{id}/questions/repetition",
  tags: TAGS,
  summary:
    "The real repetition of each day by level: the share of a quiz two people of a level share, against the 30% target.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams },
  responses: {
    200: jsonResponse("The repetition", editionQuestionRepetitionDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const hardestQuestionsRoute = createRoute({
  method: "get",
  path: "/challenges/editions/{id}/questions/hardest",
  tags: TAGS,
  summary:
    "The approved questions people miss the most (served enough times), to calibrate the levels.",
  middleware: can(PERMISSIONS.challenges.view),
  request: { params: idParams },
  responses: {
    200: jsonResponse("The most missed questions", hardQuestionsDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const generateEditionRoute = createRoute({
  method: "post",
  path: "/challenges/editions/{id}/questions/generate",
  tags: TAGS,
  summary:
    "Queue the bank of the whole edition as one batch (a request per day and level); days without text are skipped and listed.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams },
  responses: {
    200: jsonResponse(
      "The batch and the skipped days",
      generateEditionQuestionsResponse,
    ),
    404: problemResponse("Not found"),
    ...GENERATION_ERRORS,
    ...guardedResponses,
  },
});

const collectEditionRoute = createRoute({
  method: "post",
  path: "/challenges/editions/{id}/questions/collect",
  tags: TAGS,
  summary:
    "Look at the waiting batches of an edition and store the answers that arrived as pending questions.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: { params: idParams },
  responses: {
    200: jsonResponse("What changed", collectQuestionsResponse),
    503: GENERATION_ERRORS[503],
    ...guardedResponses,
  },
});

const getGuideRoute = createRoute({
  method: "get",
  path: "/challenges/questions/guide",
  tags: TAGS,
  summary:
    "The church's guide for the AI-written questions (empty when it has none).",
  middleware: can(PERMISSIONS.challenges.view),
  responses: {
    200: jsonResponse("The guide", questionGuideDto),
    ...guardedResponses,
  },
});

const putGuideRoute = createRoute({
  method: "put",
  path: "/challenges/questions/guide",
  tags: TAGS,
  summary:
    "Replace the church's guide for the AI-written questions; the next generation uses it.",
  middleware: can(PERMISSIONS.challenges.edit),
  request: jsonBody(questionGuideBody),
  responses: {
    200: jsonResponse("The saved guide", questionGuideDto),
    ...guardedResponses,
  },
});

export const challengeQuestionBankRoutes = createRouter()
  .openapi(getGuideRoute, async (c) =>
    c.json(
      {
        guide: await findQuestionGuide(
          asAuthenticated(c.get("ctx")).organizationId,
        ),
      },
      200,
    ),
  )
  .openapi(putGuideRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(
      await updateQuestionGuide(
        auditSourceFrom(ctx, ctx.organizationId),
        ctx.organizationId,
        c.req.valid("json"),
      ),
      200,
    );
  })
  .openapi(listBankRoute, async (c) =>
    c.json(
      await listQuestionBank(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(generateDayRoute, async (c) =>
    c.json(
      await generateDayQuestions(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(approveLevelRoute, async (c) =>
    c.json(
      await approveLevelQuestions(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(updateQuestionRoute, async (c) =>
    c.json(
      await updateQuestion(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(setStatusRoute, async (c) =>
    c.json(
      await setQuestionStatus(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(editionQuestionsRoute, async (c) =>
    c.json(
      await getEditionQuestions(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(editionRepetitionRoute, async (c) =>
    c.json(
      await getEditionRepetition(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(hardestQuestionsRoute, async (c) =>
    c.json(
      await getHardestQuestions(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(generateEditionRoute, async (c) =>
    c.json(
      await enqueueEditionQuestions(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
      ),
      200,
    ),
  )
  .openapi(collectEditionRoute, async (c) => {
    const ctx = asAuthenticated(c.get("ctx"));
    return c.json(
      await collectQuestionBatches(
        {
          organizationId: ctx.organizationId,
          editionId: c.req.valid("param").id,
        },
        (organizationId) => auditSourceFrom(ctx, organizationId),
      ),
      200,
    );
  });
