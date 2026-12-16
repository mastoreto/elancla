import {
  archiveBody,
  createTreasuryCategoryBody,
  PERMISSIONS,
  reorderTreasuryCategoriesBody,
  treasuryCategoryDto,
  treasuryCategoryListDto,
  treasuryListQuery,
  updateTreasuryCategoryBody,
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
  createTreasuryCategory,
  listTreasuryCategories,
  reorderTreasuryCategories,
  setTreasuryCategoryArchived,
  updateTreasuryCategory,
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
  path: "/treasury/categories",
  tags: TAGS,
  summary:
    "List the categories, income first, each type in its order (archived ones only with includeArchived=true); also open to whoever reads movements.",
  middleware: [
    requireSession,
    requireAnyPermission(
      PERMISSIONS.categories.view,
      PERMISSIONS.movements.view,
    ),
  ],
  request: { query: treasuryListQuery },
  responses: {
    200: jsonResponse("The categories", treasuryCategoryListDto),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/treasury/categories",
  tags: TAGS,
  summary: "Create a category; it goes last of its type (D-44).",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.categories.create),
  ],
  request: { body: jsonBody(createTreasuryCategoryBody) },
  responses: {
    201: jsonResponse("Created", treasuryCategoryDto),
    400: problemResponse("The body is not valid"),
    409: problemResponse("The name is already in use (category_name_taken)"),
    ...guardedResponses,
  },
});

const reorderRoute = createRoute({
  method: "put",
  path: "/treasury/categories/order",
  tags: TAGS,
  summary:
    "Save the order of the active categories of one type (needs categories:edit); the list must have every one of them (invalid_order).",
  middleware: [requireSession, requirePermission(PERMISSIONS.categories.edit)],
  request: { body: jsonBody(reorderTreasuryCategoriesBody) },
  responses: {
    200: jsonResponse(
      "The categories in the new order",
      treasuryCategoryListDto,
    ),
    400: problemResponse(
      "The body is not valid or the list differs (invalid_order)",
    ),
    ...guardedResponses,
  },
});

const patchRoute = createRoute({
  method: "patch",
  path: "/treasury/categories/{id}",
  tags: TAGS,
  summary:
    "Rename a category or change its code (the type is fixed); `version` is the one read (409 stale_version if it moved).",
  middleware: [requireSession, requirePermission(PERMISSIONS.categories.edit)],
  request: { params: idParams, body: jsonBody(updateTreasuryCategoryBody) },
  responses: {
    200: jsonResponse("After the change", treasuryCategoryDto),
    400: problemResponse("The body is not valid"),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or category_name_taken"),
    ...guardedResponses,
  },
});

const archiveRoute = createRoute({
  method: "post",
  path: "/treasury/categories/{id}/archive",
  tags: TAGS,
  summary:
    "Archive the category (needs categories:delete): it leaves the selectors but stays on its movements.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.categories.delete),
  ],
  request: { params: idParams, body: jsonBody(archiveBody) },
  responses: {
    200: jsonResponse("After the change", treasuryCategoryDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version"),
    ...guardedResponses,
  },
});

const unarchiveRoute = createRoute({
  method: "post",
  path: "/treasury/categories/{id}/unarchive",
  tags: TAGS,
  summary: "Bring an archived category back (needs categories:edit).",
  middleware: [requireSession, requirePermission(PERMISSIONS.categories.edit)],
  request: { params: idParams, body: jsonBody(archiveBody) },
  responses: {
    200: jsonResponse("After the change", treasuryCategoryDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version"),
    ...guardedResponses,
  },
});

export const treasuryCategoriesRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listTreasuryCategories(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query").includeArchived,
      ),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createTreasuryCategory(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(reorderRoute, async (c) =>
    c.json(
      await reorderTreasuryCategories(
        asAuthenticated(c.get("ctx")),
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(patchRoute, async (c) =>
    c.json(
      await updateTreasuryCategory(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(archiveRoute, async (c) =>
    c.json(
      await setTreasuryCategoryArchived(asAuthenticated(c.get("ctx")), {
        id: c.req.valid("param").id,
        version: c.req.valid("json").version,
        archived: true,
      }),
      200,
    ),
  )
  .openapi(unarchiveRoute, async (c) =>
    c.json(
      await setTreasuryCategoryArchived(asAuthenticated(c.get("ctx")), {
        id: c.req.valid("param").id,
        version: c.req.valid("json").version,
        archived: false,
      }),
      200,
    ),
  );
