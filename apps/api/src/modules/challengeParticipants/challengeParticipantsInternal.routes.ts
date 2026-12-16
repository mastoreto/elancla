import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../../core/createApp";
import { jsonResponse, problemResponse } from "../../core/openapi";
import { requireCronSecret } from "../media";
import { sendChallengeReminders } from "./useCases";

const remindersRoute = createRoute({
  method: "get",
  path: "/internal/challenge/reminders",
  tags: ["internal"],
  summary:
    "Cron every five minutes (D-64): Web Push reminders of the challenge.",
  middleware: [requireCronSecret],
  responses: {
    200: jsonResponse(
      "What was sent",
      z.object({ sent: z.number(), removed: z.number(), failed: z.number() }),
    ),
    401: problemResponse("The cron secret is missing or wrong"),
  },
});

export const challengeParticipantsInternalRoutes = createRouter().openapi(
  remindersRoute,
  async (c) => c.json(await sendChallengeReminders({ now: new Date() }), 200),
);
