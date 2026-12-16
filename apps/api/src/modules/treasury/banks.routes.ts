import {
  bankDto,
  bankListDto,
  createBankBody,
  PERMISSIONS,
} from "@ancla/contracts";
import { createRoute } from "@hono/zod-openapi";
import { requireSession } from "../../core/auth";
import { requireAnyPermission, requirePermission } from "../../core/authz";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import {
  guardedResponses,
  jsonResponse,
  problemResponse,
} from "../../core/openapi";
import { createBank, listBanks } from "./useCases";

const TAGS = ["treasury"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const listRoute = createRoute({
  method: "get",
  path: "/treasury/banks",
  tags: TAGS,
  summary:
    "The suggested banks of the church's country plus the ones it added.",
  middleware: [
    requireSession,
    requireAnyPermission(PERMISSIONS.accounts.view, PERMISSIONS.movements.view),
  ],
  responses: {
    200: jsonResponse("The banks", bankListDto),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/treasury/banks",
  tags: TAGS,
  summary: "Add a bank the catalog does not have (needs accounts:create).",
  middleware: [requireSession, requirePermission(PERMISSIONS.accounts.create)],
  request: {
    body: {
      content: { "application/json": { schema: createBankBody } },
      required: true,
    },
  },
  responses: {
    201: jsonResponse("Created", bankDto),
    400: problemResponse("The body is not valid"),
    409: problemResponse("The name is already in use (bank_name_taken)"),
    ...guardedResponses,
  },
});

export const treasuryBanksRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(await listBanks(asAuthenticated(c.get("ctx")).organizationId), 200),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createBank(asAuthenticated(c.get("ctx")), c.req.valid("json")),
      201,
    ),
  );
