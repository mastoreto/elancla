import type { BlogPostDraftSnapshot } from "@ancla/contracts";
import { nextSeriesOrder } from "../../../../sermons/domain/nextSeriesOrder";
import type { CompleteDraftContext } from "../../editorialTypes";

/**
 * A post joining a series takes the position after the last one, in the order they join; it keeps
 * the position it already had there. A position sent by the client is a deliberate change.
 */
export async function assignSeriesOrder(
  { tx, ctx, entityId, previous }: CompleteDraftContext,
  snapshot: BlogPostDraftSnapshot,
): Promise<BlogPostDraftSnapshot> {
  const { seriesId, seriesOrder } = snapshot;
  if (seriesId === undefined || seriesOrder !== undefined) return snapshot;
  const kept = (previous as BlogPostDraftSnapshot[]).find(
    (earlier) =>
      earlier.seriesId === seriesId && earlier.seriesOrder !== undefined,
  );
  if (kept) return { ...snapshot, seriesOrder: kept.seriesOrder };
  // ponytail: two posts joining at the same instant may share a position (the site breaks the
  // tie by date); lock the series row if that ever happens.
  const others = await tx.contentRevision.findMany({
    where: {
      organizationId: ctx.organizationId,
      contentType: "BLOG_POST",
      entityId: { not: entityId },
      state: { not: "SUPERSEDED" },
    },
    select: { snapshot: true },
  });
  const snapshots = others.map(
    (row) => row.snapshot as unknown as BlogPostDraftSnapshot,
  );
  return { ...snapshot, seriesOrder: nextSeriesOrder(snapshots, seriesId) };
}
