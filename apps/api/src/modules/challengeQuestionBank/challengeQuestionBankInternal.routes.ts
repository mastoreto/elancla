import { collectQuestionsResponse } from "@ancla/contracts";
import { createRoute } from "@hono/zod-openapi";
import { auditSourceForSystem } from "../../core/audit";
import { createRouter } from "../../core/createApp";
import { jsonResponse, problemResponse } from "../../core/openapi";
import { requireCronSecret } from "../media";
import { collectQuestionBatches } from "./useCases";

const CRON_LABEL = "cron";

const collectRoute = createRoute({
  method: "get",
  path: "/internal/challenge/questions/collect",
  tags: ["internal"],
  summary:
    "Daily cron (plan 1.14): stores the answers of the finished question batches of every church.",
  middleware: [requireCronSecret],
  responses: {
    200: jsonResponse("What changed", collectQuestionsResponse),
    401: problemResponse("The cron secret is missing or wrong"),
    503: problemResponse(
      "The provider is not set up (question_generator_not_configured)",
    ),
  },
});

export const challengeQuestionBankInternalRoutes = createRouter().openapi(
  collectRoute,
  async (c) =>
    c.json(
      await collectQuestionBatches({}, (organizationId) =>
        auditSourceForSystem(organizationId, CRON_LABEL),
      ),
      200,
    ),
);
