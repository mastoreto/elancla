import { createHash } from "node:crypto";
import {
  AUDIT_ACTIONS,
  type PrintableReport,
  type PrintFormat,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";

interface ReportExport {
  report: PrintableReport;
  /** The number printed on the document: the label of the audit row. */
  documentNumber: string;
  /** What was asked for: the period, the filters. */
  parameters: Record<string, unknown>;
  format: PrintFormat;
  rowCount: number;
  /** The extracted information, without the head: its hash says exactly what left (D-17). */
  data: unknown;
  entity?: { type: string; id: string };
}

/**
 * Writes down what a printable report took out of the system (D-17): which report, with which
 * parameters, in which format, how many rows and the hash of the data. Strict: when the trail
 * cannot record the extraction, the caller never answers with the data.
 */
export async function recordReportExport(
  ctx: AuthenticatedContext,
  input: ReportExport,
): Promise<void> {
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.report.exported,
    entity: input.entity,
    metadata: {
      entityLabel: input.documentNumber,
      report: input.report,
      parameters: input.parameters,
      format: input.format,
      rowCount: input.rowCount,
      dataHash: createHash("sha256")
        .update(JSON.stringify(input.data))
        .digest("hex"),
    },
  });
}
