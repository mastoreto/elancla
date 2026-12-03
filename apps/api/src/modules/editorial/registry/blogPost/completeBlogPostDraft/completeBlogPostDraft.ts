import type { BlogPostDraftSnapshot } from "@ancla/contracts";
import type { CompleteDraftContext } from "../../editorialTypes";
import { assignSeriesOrder } from "../assignSeriesOrder";

/** What the system decides on a post draft, so the author does not have to. */
export async function completeBlogPostDraft(
  context: CompleteDraftContext,
): Promise<Record<string, unknown>> {
  const snapshot = context.snapshot as BlogPostDraftSnapshot;
  return assignSeriesOrder(context, snapshot);
}
