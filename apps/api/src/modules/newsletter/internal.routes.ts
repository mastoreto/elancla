import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "../../core/createApp";
import { jsonResponse, problemResponse } from "../../core/openapi";
import { requireCronSecret } from "../media";
import { purgePendingSubscribers } from "./useCases";

const purgeRoute = createRoute({
  method: "get",
  path: "/internal/newsletter/purge",
  tags: ["internal"],
  summary:
    "Cron job: delete the subscribers who never confirmed in 30 days. Bearer CRON_SECRET, no session.",
  middleware: [requireCronSecret],
  responses: {
    200: jsonResponse(
      "How many pending subscribers were removed",
      z.object({ purged: z.number().int().nonnegative() }),
    ),
    401: problemResponse("Missing or wrong bearer"),
  },
});

export const newsletterInternalRoutes = createRouter().openapi(
  purgeRoute,
  async (c) => c.json({ purged: await purgePendingSubscribers() }, 200),
);
