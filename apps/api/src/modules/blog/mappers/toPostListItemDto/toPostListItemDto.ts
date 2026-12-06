import type { BlogPostDraftSnapshot, PostListItemDto } from "@ancla/contracts";
import { type RevisionRow, toRevisionSummaryDto } from "../../../editorial";
import type { PostViewTotals } from "../../data";

interface PostListInput {
  id: string;
  defaultLocale: string;
  live: RevisionRow | null;
  working: RevisionRow | null;
  /** Names by id, already resolved to the organization's default language. */
  categoryNames: ReadonlyMap<string, string>;
  authorNames: ReadonlyMap<string, string>;
  views: PostViewTotals | undefined;
  publicUrl: string | null;
}

/** The revision being edited wins over the published one: it is what the CRM list should show. */
export function toPostListItemDto({
  id,
  defaultLocale,
  live,
  working,
  categoryNames,
  authorNames,
  views,
  publicUrl,
}: PostListInput): PostListItemDto {
  const current = working ?? live;
  const snapshot = current?.snapshot as unknown as
    | BlogPostDraftSnapshot
    | undefined;
  const { categoryId = "", authorProfileId = "" } = snapshot ?? {};
  const categoryName = categoryNames.get(categoryId);
  const authorName = authorNames.get(authorProfileId);
  return {
    id,
    title: snapshot?.translations[defaultLocale]?.title ?? null,
    category:
      categoryName === undefined
        ? null
        : { id: categoryId, name: categoryName },
    author:
      authorName === undefined
        ? null
        : { id: authorProfileId, name: authorName },
    live: live ? toRevisionSummaryDto(live) : null,
    working: working ? toRevisionSummaryDto(working) : null,
    publicUrl,
    views30d: views?.views30d ?? 0,
    viewsTotal: views?.viewsTotal ?? 0,
  };
}
