import {
  openAnswerDto,
  PERMISSIONS,
  reviewOpenAnswerBody,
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
import { reviewOpenAnswer } from "./useCases";

const reviewRoute = createRoute({
  method: "put",
  path: "/challenges/open-answers/{id}/review",
  tags: ["challenges"],
  summary:
    "Set the grade of a written answer by hand (20, 10 or 0 points); the attempt is regraded.",
  middleware: [requireSession, requirePermission(PERMISSIONS.challenges.edit)],
  request: {
    params: z.object({ id: z.uuid() }),
    body: {
      content: { "application/json": { schema: reviewOpenAnswerBody } },
      required: true,
    },
  },
  responses: {
    200: jsonResponse("The answer with its new grade", openAnswerDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

export const challengeOpenReviewRoutes = createRouter().openapi(
  reviewRoute,
  async (c) =>
    c.json(
      await reviewOpenAnswer(
        c.get("ctx") as AuthenticatedContext,
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
);
