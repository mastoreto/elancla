import type { BlogPostSnapshot } from "@ancla/contracts";
import type { GoLiveContext } from "../../editorialTypes";
import { InvalidBlogReferenceError } from "../errors";
import { findCreatorProfile } from "../findCreatorProfile";

/**
 * The author is a person of the organization holding the BLOG_AUTHOR role, or the creator's own
 * profile, which needs no role (400 `invalid_author`).
 */
export async function assertBlogAuthorValid({
  tx,
  organizationId,
  entityId,
  snapshot,
}: GoLiveContext): Promise<void> {
  const { authorProfileId } = snapshot as BlogPostSnapshot;
  const own = await findCreatorProfile(tx, organizationId, entityId);
  if (own?.id === authorProfileId) return;
  const author = await tx.personProfile.findFirst({
    where: {
      id: authorProfileId,
      organizationId,
      roles: { some: { context: "BLOG_AUTHOR" } },
    },
    select: { id: true },
  });
  if (!author) {
    throw new InvalidBlogReferenceError(
      "invalid_author",
      "The author must be a person profile with the blog author role",
    );
  }
}
