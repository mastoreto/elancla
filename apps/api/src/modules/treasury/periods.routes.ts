import {
  closeFiscalYearBody,
  closePeriodBody,
  closePeriodResultDto,
  fiscalYearCloseDto,
  PERMISSIONS,
  periodDto,
  periodListDto,
  periodListQuery,
  periodMonthParams,
  periodYearParams,
  reopenPeriodBody,
} from "@ancla/contracts";
import { createRoute, type z } from "@hono/zod-openapi";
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
  closeFiscalYear,
  closePeriod,
  listPeriods,
  reopenPeriod,
} from "./useCases";

const TAGS = ["treasury"];

const asAuthenticated = (ctx: unknown): AuthenticatedContext =>
  ctx as AuthenticatedContext;

const jsonBody = <Schema extends z.ZodType>(schema: Schema) => ({
  content: { "application/json": { schema } },
  required: true as const,
});

const listRoute = createRoute({
  method: "get",
  path: "/treasury/periods",
  tags: TAGS,
  summary:
    "The twelve months of a year (the current one by default): open or closed, the cash each held on its last day and the reopenings, plus the fiscal-year close when the assembly approved the year.",
  middleware: [
    requireSession,
    requireAnyPermission(
      PERMISSIONS.movements.view,
      PERMISSIONS.periods.close,
      PERMISSIONS.periods.reopen,
      PERMISSIONS.periods.closeYear,
    ),
  ],
  request: { query: periodListQuery },
  responses: {
    200: jsonResponse("The months of the year", periodListDto),
    400: problemResponse("The year is not valid"),
    ...guardedResponses,
  },
});

const closeRoute = createRoute({
  method: "post",
  path: "/treasury/periods/{year}/{month}/close",
  tags: TAGS,
  summary:
    "Close a month that already ended (D-46): nothing dated in it is written, edited, voided or voted afterwards. When the cash and the safe do not end at zero, `pendingDepositNote` is required and the answer carries a `cash_not_zero` warning.",
  middleware: [requireSession, requirePermission(PERMISSIONS.periods.close)],
  request: { params: periodMonthParams, body: jsonBody(closePeriodBody) },
  responses: {
    200: jsonResponse(
      "The closed month and its warnings",
      closePeriodResultDto,
    ),
    400: problemResponse(
      "pending_deposit_note_required (cash left and no note) or before_start_date",
    ),
    409: problemResponse(
      "period_not_over, period_already_closed or fiscal_year_closed",
    ),
    ...guardedResponses,
  },
});

const reopenRoute = createRoute({
  method: "post",
  path: "/treasury/periods/{year}/{month}/reopen",
  tags: TAGS,
  summary:
    "Open a closed month again, with a reason (D-46). Audited. A month of a fiscal year the assembly closed does not open.",
  middleware: [requireSession, requirePermission(PERMISSIONS.periods.reopen)],
  request: { params: periodMonthParams, body: jsonBody(reopenPeriodBody) },
  responses: {
    200: jsonResponse("The month, open again", periodDto),
    409: problemResponse("period_not_closed or fiscal_year_closed"),
    ...guardedResponses,
  },
});

const closeYearRoute = createRoute({
  method: "post",
  path: "/treasury/fiscal-years/{year}/close",
  tags: TAGS,
  summary:
    "Record that the assembly approved the balance of the year (D-69), with the assembly date and the reference of the minutes. Needs every month of the year closed. Final: it is never reopened.",
  middleware: [
    requireSession,
    requirePermission(PERMISSIONS.periods.closeYear),
  ],
  request: { params: periodYearParams, body: jsonBody(closeFiscalYearBody) },
  responses: {
    201: jsonResponse("The fiscal-year close", fiscalYearCloseDto),
    400: problemResponse("assembly_date_in_future or before_start_date"),
    409: problemResponse("months_not_closed or fiscal_year_already_closed"),
    ...guardedResponses,
  },
});

export const treasuryPeriodsRoutes = createRouter()
  .openapi(listRoute, async (c) =>
    c.json(
      await listPeriods(
        asAuthenticated(c.get("ctx")).organizationId,
        c.req.valid("query"),
      ),
      200,
    ),
  )
  .openapi(closeRoute, async (c) =>
    c.json(
      await closePeriod(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param"),
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(reopenRoute, async (c) =>
    c.json(
      await reopenPeriod(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param"),
        c.req.valid("json"),
      ),
      200,
    ),
  )
  .openapi(closeYearRoute, async (c) =>
    c.json(
      await closeFiscalYear(
        asAuthenticated(c.get("ctx")),
        c.req.valid("param").year,
        c.req.valid("json"),
      ),
      201,
    ),
  );
