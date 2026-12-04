import type { db, Prisma } from "@ancla/db";
import { NotFoundError } from "../../../../core/errors";
import { findIssueRow, type IssueRow } from "../../data";

/** The issue (not deleted) of the organization, or a 404. */
export async function requireIssueRow(
  client: Prisma.TransactionClient | typeof db,
  organizationId: string,
  id: string,
): Promise<IssueRow> {
  const row = await findIssueRow(client, organizationId, id);
  if (!row) throw new NotFoundError("The issue was not found");
  return row;
}
