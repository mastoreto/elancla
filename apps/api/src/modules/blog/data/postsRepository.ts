import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

/** Newest first; the id (a v7 uuid) breaks ties of posts created in the same millisecond. */
export function listPostRows(
  organizationId: string,
): Promise<
  { id: string; firstLiveAt: Date | null; createdById: string | null }[]
> {
  return forOrganization(db, organizationId).post.findMany({
    select: { id: true, firstLiveAt: true, createdById: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

/** A post with no content yet: its content goes through the editorial workflow. */
export function createPostRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  createdById: string,
): Promise<{ id: string }> {
  return tx.post.create({
    data: { organizationId, createdById },
    select: { id: true },
  });
}

/** Names the CRM list shows: categories (any language, deleted ones too) by id. */
export function findCategoryNames(
  organizationId: string,
  ids: readonly string[],
): Promise<{ id: string; translations: { locale: string; name: string }[] }[]> {
  return forOrganization(db, organizationId).category.findMany({
    where: { id: { in: [...ids] } },
    select: {
      id: true,
      translations: { select: { locale: true, name: true } },
    },
  });
}

export function findAuthorNames(
  organizationId: string,
  ids: readonly string[],
): Promise<{ id: string; name: string }[]> {
  return forOrganization(db, organizationId).personProfile.findMany({
    where: { id: { in: [...ids] } },
    select: { id: true, name: true },
  });
}

export function findBlogAuthorOptions(
  organizationId: string,
): Promise<{ id: string; name: string }[]> {
  return forOrganization(db, organizationId).personProfile.findMany({
    where: { roles: { some: { context: "BLOG_AUTHOR" } } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

/** The post row with who created it, or null if it is not of the organization. */
export function findPostRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<{ id: string; createdById: string | null } | null> {
  return tx.post.findFirst({
    where: { id, organizationId },
    select: { id: true, createdById: true },
  });
}

/** Its view counters go with it (cascade); its revisions stay as history. */
export async function deletePostRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.post.deleteMany({ where: { id, organizationId } });
}
