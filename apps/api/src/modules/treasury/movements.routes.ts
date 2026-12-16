import {
  attachMovementFileBody,
  createMovementBody,
  downloadLinkDto,
  movementApprovalBody,
  movementDetailDto,
  movementListDto,
  movementListQuery,
  PERMISSIONS,
  updateMovementBody,
  voidMovementBody,
} from "@ancla/contracts";
import { createRoute, z } from "@hono/zod-openapi";
import { requireSession } from "../../core/auth";
import { requirePermission } from "../../core/authz";
import type { AuthenticatedContext } from "../../core/context";
import { createRouter } from "../../core/createApp";
import { idempotent } from "../../core/http";
import {
  guardedResponses,
  jsonResponse,
  problemResponse,
} from "../../core/openapi";
import {
  attachMovementFile,
  castMovementVote,
  createMovement,
  getMovement,
  issueMovementAttachmentDownload,
  listMovements,
  updateMovement,
  voidMovement,
} from "./useCases";

const TAGS = ["treasury"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });
const attachmentParams = z.object({
  id: z.uuid(),
  attachmentId: z.uuid(),
});
const jsonBody = <Schema extends z.ZodType>(schema: Schema) => ({
  content: { "application/json": { schema } },
  required: true as const,
});

const listRoute = createRoute({
  method: "get",
  path: "/treasury/movements",
  tags: TAGS,
  summary:
    "The ledger, newest operation date first, with the income and expense of the filtered set per currency (RF-03).",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.view)],
  request: { query: movementListQuery },
  responses: {
    200: jsonResponse("A page of movements and the totals", movementListDto),
    400: problemResponse("A filter or the cursor is not valid"),
    ...guardedResponses,
  },
});

const getRoute = createRoute({
  method: "get",
  path: "/treasury/movements/{id}",
  tags: TAGS,
  summary:
    "One entry with revisions, votes, files and linked entries. The note of a confidential designated offering needs movements.confidentialNotes:view and each read is audited.",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.view)],
  request: { params: idParams },
  responses: {
    200: jsonResponse("The movement", movementDetailDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

const createRouteDef = createRoute({
  method: "post",
  path: "/treasury/movements",
  tags: TAGS,
  summary:
    "Register an income, an expense or a transfer (two linked entries). Send an `Idempotency-Key` header: a retry with the same key and body answers with the first response instead of creating a second entry.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.movements.create),
    idempotent(),
  ],
  request: { body: jsonBody(createMovementBody) },
  responses: {
    201: jsonResponse(
      "Created (the outgoing entry of a transfer)",
      movementDetailDto,
    ),
    400: problemResponse(
      "The body is not valid, or a reference is not (invalid_account, invalid_fund, invalid_category, category_type_mismatch, invalid_attachment), the date is before the start date (before_start_date) or the transfer mixes currencies (transfer_currency_mismatch)",
    ),
    409: problemResponse(
      "general_fund_missing, attachment_limit or idempotency_in_progress",
    ),
    422: problemResponse("The Idempotency-Key was used for another request"),
    ...guardedResponses,
  },
});

const patchRoute = createRoute({
  method: "patch",
  path: "/treasury/movements/{id}",
  tags: TAGS,
  summary:
    "Edit the concept, description, counterparty, category, fund or document fields with a reason; `version` is the one read. Amount, account, currency and date cannot be edited: void and register again.",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.edit)],
  request: { params: idParams, body: jsonBody(updateMovementBody) },
  responses: {
    200: jsonResponse("After the change", movementDetailDto),
    400: problemResponse(
      "No reason, an uneditable field (field_not_editable), no counterparty on an expense or a bad reference",
    ),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or movement_not_editable"),
    ...guardedResponses,
  },
});

const voidRoute = createRoute({
  method: "post",
  path: "/treasury/movements/{id}/void",
  tags: TAGS,
  summary:
    "Void an entry with a reason: it gets a counter-entry (both legs of a transfer); a pending expense just leaves the queue.",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.void)],
  request: { params: idParams, body: jsonBody(voidMovementBody) },
  responses: {
    200: jsonResponse("After the change", movementDetailDto),
    404: problemResponse("Not found"),
    409: problemResponse("stale_version or movement_not_voidable"),
    ...guardedResponses,
  },
});

const approvalRoute = createRoute({
  method: "post",
  path: "/treasury/movements/{id}/approvals",
  tags: TAGS,
  summary:
    "A board member votes on a pending expense; reaching the quorum posts it, a rejecting quorum rejects it. Who registered it cannot vote.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.movements.approve),
  ],
  request: { params: idParams, body: jsonBody(movementApprovalBody) },
  responses: {
    201: jsonResponse("After the vote", movementDetailDto),
    404: problemResponse("Not found"),
    409: problemResponse("movement_not_pending or already_voted"),
    ...guardedResponses,
  },
});

const attachRoute = createRoute({
  method: "post",
  path: "/treasury/movements/{id}/attachments",
  tags: TAGS,
  summary:
    "Attach a finalized voucherDocument the caller uploaded through /media/uploads.",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.edit)],
  request: { params: idParams, body: jsonBody(attachMovementFileBody) },
  responses: {
    201: jsonResponse("After the change", movementDetailDto),
    400: problemResponse("invalid_attachment"),
    404: problemResponse("Not found"),
    409: problemResponse("attachment_limit or movement_not_editable"),
    ...guardedResponses,
  },
});

const downloadRoute = createRoute({
  method: "get",
  path: "/treasury/movements/{id}/attachments/{attachmentId}/download",
  tags: TAGS,
  summary:
    "A 60-second link to a file of the movement. Every issue is audited.",
  middleware: [requireSession, requirePermission(PERMISSIONS.movements.view)],
  request: { params: attachmentParams },
  responses: {
    200: jsonResponse("The short-lived link", downloadLinkDto),
    404: problemResponse("Not found"),
    ...guardedResponses,
  },
});

export const treasuryMovementsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listMovements(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query"),
      ),
      200,
    ),
  )
  .openapi(getRoute, async (c) =>
    c.json(
      await getMovement(asAuthenticated(c.get("ctx")), c.req.valid("param").id),
      200,
    ),
  )
  .openapi(createRouteDef, async (c) =>
    c.json(
      await createMovement(asAuthenticated(c.get("ctx")), c.req.valid("json")),
      201,
    ),
  )
  .openapi(patchRoute, async (c) =>
    c.json(
      await updateMovement(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(voidRoute, async (c) =>
    c.json(
      await voidMovement(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(approvalRoute, async (c) =>
    c.json(
      await castMovementVote(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(attachRoute, async (c) =>
    c.json(
      await attachMovementFile(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("json"),
      ),
      201,
    ),
  )
  .openapi(downloadRoute, async (c) => {
    const { id, attachmentId } = c.req.valid("param");
    return c.json(
      await issueMovementAttachmentDownload(asAuthenticated(c.get("ctx")), {
        movementId: id,
        attachmentId,
      }),
      200,
    );
  });
