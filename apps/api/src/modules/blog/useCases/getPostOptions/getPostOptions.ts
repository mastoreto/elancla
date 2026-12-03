import type { BlogPostDraftSnapshot, PostOptionsDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import type { AuthenticatedContext } from "../../../../core/context";
import { NotFoundError } from "../../../../core/errors";
import {
  blogPostVisibleTo,
  findCreatorProfile,
  listCurrentRevisionRows,
  seesEveryPost,
} from "../../../editorial";
import {
  findBlogAuthorOptions,
  findOrganizationBlogConfig,
  listPostRows,
} from "../../data";

const LIVE_STATES = ["PUBLISHED", "PAUSED"];

/**
 * Someone else's post is offered only if it is live, and by its live title: the restriction on
 * who sees a post must not leak a draft through the "related" picker.
 */
async function relatablePosts(
  { organizationId, access, user }: AuthenticatedContext,
  postId: string,
): Promise<PostOptionsDto["relatable"]> {
  const [posts, revisions, config, seesAll] = await Promise.all([
    listPostRows(organizationId),
    listCurrentRevisionRows(organizationId, "BLOG_POST"),
    findOrganizationBlogConfig(db, organizationId),
    seesEveryPost(db, organizationId, access, user.id),
  ]);
  return posts
    .filter((post) => post.id !== postId)
    .flatMap(({ id, createdById }) => {
      const own = revisions.filter((row) => row.entityId === id);
      const live = own.find((row) => LIVE_STATES.includes(row.state));
      const visible = seesAll || createdById === user.id;
      const shown = visible ? (own.find((row) => row !== live) ?? live) : live;
      if (!shown) return [];
      const snapshot = shown.snapshot as unknown as BlogPostDraftSnapshot;
      const title = snapshot.translations[config?.defaultLocale ?? ""]?.title;
      return title ? [{ id, title }] : [];
    });
}

export async function getPostOptions(
  ctx: AuthenticatedContext,
  postId: string,
): Promise<PostOptionsDto> {
  const { organizationId, access, user } = ctx;
  const exists = await db.post.count({ where: { id: postId, organizationId } });
  if (
    exists === 0 ||
    !(await blogPostVisibleTo(db, organizationId, postId, access, user.id))
  ) {
    throw new NotFoundError("The post was not found");
  }
  const [authors, profile, relatable] = await Promise.all([
    findBlogAuthorOptions(organizationId),
    findCreatorProfile(db, organizationId, postId),
    relatablePosts(ctx, postId),
  ]);
  const listed = authors.some((author) => author.id === profile?.id);
  return {
    authors: profile && !listed ? [profile, ...authors] : authors,
    creatorAuthorId: profile?.id ?? null,
    authorLocked: profile !== null && !access.isAdmin,
    relatable,
  };
}
