import {
  cashVoucherDto,
  cashVoucherQuery,
  PERMISSIONS,
  pendingDocumentsDto,
  pendingDocumentsQuery,
  treasuryLedgerDto,
  treasuryLedgerQuery,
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
import {
  getCashVoucher,
  getPendingDocuments,
  getTreasuryLedger,
} from "./useCases";

const TAGS = ["treasury"];
const EXPORT_NOTE =
  "Needs reports:export and each call is audited with its parameters, format, row count and the hash of the data (D-17).";

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const idParams = z.object({ id: z.uuid() });

const ledgerRoute = createRoute({
  method: "get",
  path: "/treasury/ledger",
  tags: TAGS,
  summary: `The treasury book of a period (D-69): per cash, safe and bank account the opening balance, the entries that counted with their running balance and the closing balance, per currency, under the legal head of the church. ${EXPORT_NOTE}`,
  middleware: [requireSession, requirePermission(PERMISSIONS.reports.export)],
  request: { query: treasuryLedgerQuery },
  responses: {
    200: jsonResponse("The book of the period", treasuryLedgerDto),
    400: problemResponse(
      "The period is not valid (ends before it starts, longer than a year) or has too many rows (report_too_large)",
    ),
    404: problemResponse("The account was not found"),
    ...guardedResponses,
  },
});

// Registered before `/treasury/movements/{id}` in the app: the literal path must win over the id.
const pendingDocumentsRoute = createRoute({
  method: "get",
  path: "/treasury/movements/pending-documents",
  tags: TAGS,
  summary: `The expenses that went out with their backing still pending, for the Fiscal Commission (D-69): posted, already dated and not cancelled, oldest first. ${EXPORT_NOTE}`,
  middleware: [requireSession, requirePermission(PERMISSIONS.reports.export)],
  request: { query: pendingDocumentsQuery },
  responses: {
    200: jsonResponse("The list", pendingDocumentsDto),
    400: problemResponse(
      "The period is not valid or has too many rows (report_too_large)",
    ),
    ...guardedResponses,
  },
});

const cashVoucherRoute = createRoute({
  method: "get",
  path: "/treasury/movements/{id}/document",
  tags: TAGS,
  summary: `The cash voucher of one posted income or expense (D-69), numbered with the code of the entry. ${EXPORT_NOTE}`,
  middleware: [requireSession, requirePermission(PERMISSIONS.reports.export)],
  request: { params: idParams, query: cashVoucherQuery },
  responses: {
    200: jsonResponse("The voucher", cashVoucherDto),
    404: problemResponse("Not found"),
    409: problemResponse(
      "voucher_not_available: a transfer, a cancelled entry, a counter-entry or an expense waiting for approval",
    ),
    ...guardedResponses,
  },
});

export const treasuryPrintablesRoutes = createRouter()
  .openapi(ledgerRoute, async (c) =>
    c.json(
      await getTreasuryLedger(
        asAuthenticated(c.get("ctx")),
        c.req.valid("query"),
      ),
      200,
    ),
  )
  .openapi(pendingDocumentsRoute, async (c) =>
    c.json(
      await getPendingDocuments(
        asAuthenticated(c.get("ctx")),
        c.req.valid("query"),
      ),
      200,
    ),
  )
  .openapi(cashVoucherRoute, async (c) =>
    c.json(
      await getCashVoucher(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").id,
        c.req.valid("query"),
      ),
      200,
    ),
  );
