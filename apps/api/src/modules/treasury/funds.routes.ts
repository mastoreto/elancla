import {
  archiveBody,
  createFundBody,
  fundDto,
  fundListDto,
  PERMISSIONS,
  treasuryListQuery,
  updateFundBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import { requireSession } from "../../core/auth";
import { requireAnyPermission, requirePermission } from "../../core/authz";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import {
  guardedResponses,
  jsonResponse,
  problemResponse,
} from "../../core/openapi";
import { createFund, listFunds, setFundArchived, updateFund } from "./useCases";

const TAGS = ["treasury"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });
const jsonBody = <Schema extends z.ZodType>(schema: Schema) => ({
  content: { "application/json": { schema } },
  required: true as const,
});

const listRoute = createRoute({
  method: "get",
  path: "/treasury/funds",
  tags: TAGS,
  summary:
    "List the funds, the general one first (archived ones only with includeArchived=true); also open to whoever reads movements.",
  middleware: [
    requireSession,
    requireAnyPermission(PERMISSIONS.funds.view, PERMISSIONS.movements.view),
  ],
  request: { query: treasuryListQuery },
  responses: {
    200: jsonResponse("The funds", fundListDto),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/treasury/funds",
  tags: TAGS,
  summary:
    "Repair a missing general or ministry fund (they are created with the organization and the ministry). There are no manual project funds until phase 2.5.",
  middleware: [requireSession, requirePermission(PERMISSIONS.funds.create)],
  request: { body: jsonBody(createFundBody) },
  responses: {
    201: jsonResponse("Created", fundDto),
    400: problemResponse(
      "The body is not valid or the ministry is not the organization's (invalid_ministry)",
    ),
    409: problemResponse("The fund already exists (fund_exists)"),
    ...guardedResponses,
  },
});

const patchRoute = createRoute({
  method: "patch",
  path: "/treasury/funds/{id}",
  tags: TAGS,
  summary:
    "Rename a fund; `version` is the one read (409 stale_version if it moved).",
  middleware: [requireSession, requirePermission(PERMISSIONS.funds.edit)],
  request: { params: idParams, body: jsonBody(updateFundBody) },
  responses: {
    200: jsonResponse("After the change", fundDto),
    400: problemResponse("The body is not valid"),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or fund_name_taken"),
    ...guardedResponses,
  },
});

const archiveRoute = createRoute({
  method: "post",
  path: "/treasury/funds/{id}/archive",
  tags: TAGS,
  summary:
    "Archive the fund (needs funds:delete); never the general one (general_fund_required).",
  middleware: [requireSession, requirePermission(PERMISSIONS.funds.delete)],
  request: { params: idParams, body: jsonBody(archiveBody) },
  responses: {
    200: jsonResponse("After the change", fundDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or general_fund_required"),
    ...guardedResponses,
  },
});

const unarchiveRoute = createRoute({
  method: "post",
  path: "/treasury/funds/{id}/unarchive",
  tags: TAGS,
  summary: "Bring an archived fund back (needs funds:edit).",
  middleware: [requireSession, requirePermission(PERMISSIONS.funds.edit)],
  request: { params: idParams, body: jsonBody(archiveBody) },
  responses: {
    200: jsonResponse("After the change", fundDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version"),
    ...guardedResponses,
  },
});

export const treasuryFundsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listFunds(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query").includeArchived,
      ),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createFund(asAuthenticated(c.get("ctx")), c.req.valid("json")),
      201,
    ),
  )
  .openapi(patchRoute, async (c) =>
    c.json(
      await updateFund(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(archiveRoute, async (c) =>
    c.json(
      await setFundArchived(asAuthenticated(c.get("ctx")), {
        id: c.req.valid("param").id,
        version: c.req.valid("json").version,
        archived: true,
      }),
      200,
    ),
  )
  .openapi(unarchiveRoute, async (c) =>
    c.json(
      await setFundArchived(asAuthenticated(c.get("ctx")), {
        id: c.req.valid("param").id,
        version: c.req.valid("json").version,
        archived: false,
      }),
      200,
    ),
  );
