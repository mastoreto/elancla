import { balancesDto, balancesQuery, PERMISSIONS } from "@ancla/contracts";
import { createRoute } from "@hono/zod-openapi";
import { requireSession } from "../../core/auth";
import { requirePermission } from "../../core/authz";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import {
  guardedResponses,
  jsonResponse,
  problemResponse,
} from "../../core/openapi";
import { getBalances } from "./useCases";

const balancesRoute = createRoute({
  method: "get",
  path: "/treasury/balances",
  tags: ["treasury"],
  summary:
    "Balance of each account or fund per currency on a day (RF-02): posted entries dated on or before it.",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.view)],
  request: { query: balancesQuery },
  responses: {
    200: jsonResponse("The balances", balancesDto),
    400: problemResponse("A parameter is not valid"),
    ...guardedResponses,
  },
});

export const treasuryBalancesRoutes = createRouter().openapi(
  balancesRoute,
  async (c) =>
    c.json(
      await getBalances(
        (c.get("ctx") as AuthenticatedContext).organizationId,
        c.req.valid("query"),
      ),
      200,
    ),
);
