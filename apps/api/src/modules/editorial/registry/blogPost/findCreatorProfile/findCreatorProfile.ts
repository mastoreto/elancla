import type { Prisma } from "@ancla/db";

/** The person profile linked to whoever created the post, if they have one. */
export async function findCreatorProfile(
  tx: Prisma.TransactionClient,
  organizationId: string,
  postId: string,
): Promise<{ id: string; name: string } | null> {
  const post = await tx.post.findFirst({
    where: { id: postId, organizationId },
    select: { createdById: true },
  });
  if (!post?.createdById) return null;
  return tx.personProfile.findFirst({
    where: { organizationId, userId: post.createdById },
    select: { id: true, name: true },
  });
}
