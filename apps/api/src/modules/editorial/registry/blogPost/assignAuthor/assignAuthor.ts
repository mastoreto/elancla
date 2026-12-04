import type { BlogPostDraftSnapshot } from "@ancla/contracts";
import type { CompleteDraftContext } from "../../editorialTypes";
import { findCreatorProfile } from "../findCreatorProfile";

/**
 * A creator with a person profile signs their post: it defaults to them, and only the admin may
 * name someone else (what anyone else sends is ignored in favour of what was already stored).
 */
export async function assignAuthor(
  { tx, ctx, entityId, previous }: CompleteDraftContext,
  snapshot: BlogPostDraftSnapshot,
): Promise<BlogPostDraftSnapshot> {
  const profile = await findCreatorProfile(tx, ctx.organizationId, entityId);
  if (!profile) return snapshot;
  const stored = (previous as BlogPostDraftSnapshot[])[0]?.authorProfileId;
  const authorProfileId = ctx.access.isAdmin
    ? (snapshot.authorProfileId ?? profile.id)
    : (stored ?? profile.id);
  return { ...snapshot, authorProfileId };
}
