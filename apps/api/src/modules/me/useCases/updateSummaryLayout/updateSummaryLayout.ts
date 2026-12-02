import type { SummaryLayoutBody } from "@ancla/contracts";
import { saveSummaryLayout } from "../../data";

/** A personal preference of one's own account: no permission and no audit trail. */
export function updateSummaryLayout(
  userId: string,
  body: SummaryLayoutBody,
): Promise<void> {
  return saveSummaryLayout(userId, body);
}
