import type { Prisma } from "@ancla/db";
import type { Access } from "../../../../../core/context";
import { findReviewSettings } from "../../../data";
import { isReviewer } from "../../../domain/reviewRules";

/** The blog's reviewers (the admin always is one) see every post; anyone else, only their own. */
export async function seesEveryPost(
  tx: Prisma.TransactionClient,
  organizationId: string,
  access: Access,
  userId: string,
): Promise<boolean> {
  const settings = await findReviewSettings(tx, organizationId, "BLOG_POST");
  const roleIds = access.roles.map((role) => role.id);
  return isReviewer(settings, { userId, roleIds, isAdmin: access.isAdmin });
}

/** The `entitiesVisibleTo` hook of blog posts. */
export async function blogPostsVisibleTo(
  tx: Prisma.TransactionClient,
  organizationId: string,
  entityIds: readonly string[],
  access: Access,
  userId: string,
): Promise<Set<string>> {
  if (await seesEveryPost(tx, organizationId, access, userId))
    return new Set(entityIds);
  const own = await tx.post.findMany({
    where: { organizationId, id: { in: [...entityIds] }, createdById: userId },
    select: { id: true },
  });
  return new Set(own.map(({ id }) => id));
}

/** The `entityVisibleTo` hook: someone else's post is a 404 on every editorial route. */
export async function blogPostVisibleTo(
  tx: Prisma.TransactionClient,
  organizationId: string,
  entityId: string,
  access: Access,
  userId: string,
): Promise<boolean> {
  const visible = await blogPostsVisibleTo(
    tx,
    organizationId,
    [entityId],
    access,
    userId,
  );
  return visible.has(entityId);
}
