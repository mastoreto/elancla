import {
  archiveBody,
  createTreasuryAccountBody,
  PERMISSIONS,
  treasuryAccountDto,
  treasuryAccountListDto,
  treasuryListQuery,
  updateTreasuryAccountBody,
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
import {
  createTreasuryAccount,
  listTreasuryAccounts,
  setTreasuryAccountArchived,
  updateTreasuryAccount,
} from "./useCases";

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
  path: "/treasury/accounts",
  tags: TAGS,
  summary:
    "List the accounts (archived ones only with includeArchived=true); also open to whoever reads movements.",
  middleware: [
    requireSession,
    requireAnyPermission(PERMISSIONS.accounts.view, PERMISSIONS.movements.view),
  ],
  request: { query: treasuryListQuery },
  responses: {
    200: jsonResponse("The accounts", treasuryAccountListDto),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/treasury/accounts",
  tags: TAGS,
  summary: "Create an account in one of the organization's currencies (D-43).",
  middleware: [requireSession, requirePermission(PERMISSIONS.accounts.create)],
  request: { body: jsonBody(createTreasuryAccountBody) },
  responses: {
    201: jsonResponse("Created", treasuryAccountDto),
    400: problemResponse(
      "The body is not valid, the currency is not enabled (currency_not_enabled) or the bank is not valid (invalid_bank)",
    ),
    409: problemResponse("The name is already in use (account_name_taken)"),
    ...guardedResponses,
  },
});

const patchRoute = createRoute({
  method: "patch",
  path: "/treasury/accounts/{id}",
  tags: TAGS,
  summary:
    "Replace the editable fields (kind and currency stay); `version` is the one read (409 stale_version if it moved).",
  middleware: [requireSession, requirePermission(PERMISSIONS.accounts.edit)],
  request: { params: idParams, body: jsonBody(updateTreasuryAccountBody) },
  responses: {
    200: jsonResponse("After the change", treasuryAccountDto),
    400: problemResponse(
      "The body is not valid, or it does not fit the kind (invalid_bank_fields, invalid_bank)",
    ),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or account_name_taken"),
    ...guardedResponses,
  },
});

const archiveRoute = createRoute({
  method: "post",
  path: "/treasury/accounts/{id}/archive",
  tags: TAGS,
  summary:
    "Archive the account (needs accounts:delete): it is hidden from new movements, never erased.",
  middleware: [requireSession, requirePermission(PERMISSIONS.accounts.delete)],
  request: { params: idParams, body: jsonBody(archiveBody) },
  responses: {
    200: jsonResponse("After the change", treasuryAccountDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version"),
    ...guardedResponses,
  },
});

const unarchiveRoute = createRoute({
  method: "post",
  path: "/treasury/accounts/{id}/unarchive",
  tags: TAGS,
  summary: "Bring an archived account back (needs accounts:edit).",
  middleware: [requireSession, requirePermission(PERMISSIONS.accounts.edit)],
  request: { params: idParams, body: jsonBody(archiveBody) },
  responses: {
    200: jsonResponse("After the change", treasuryAccountDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version"),
    ...guardedResponses,
  },
});

export const treasuryAccountsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listTreasuryAccounts(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query").includeArchived,
      ),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createTreasuryAccount(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(patchRoute, async (c) =>
    c.json(
      await updateTreasuryAccount(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(archiveRoute, async (c) =>
    c.json(
      await setTreasuryAccountArchived(asAuthenticated(c.get("ctx")), {
        id: c.req.valid("param").id,
        version: c.req.valid("json").version,
        archived: true,
      }),
      200,
    ),
  )
  .openapi(unarchiveRoute, async (c) =>
    c.json(
      await setTreasuryAccountArchived(asAuthenticated(c.get("ctx")), {
        id: c.req.valid("param").id,
        version: c.req.valid("json").version,
        archived: false,
      }),
      200,
    ),
  );
