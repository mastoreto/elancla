"use client";

import { PERMISSIONS, type PostListItemDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardTableHead, BoardTableList } from "@/components/dashboard/board/board-table";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { NewPostButton } from "../new-post-button";
import { POSTS_TABLE_COLUMNS, POSTS_TABLE_HEADERS, PostRow } from "../post-row";

const blogListPageContentBlogPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  table: cn("flex flex-col gap-1 p-[18px]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface BlogListPageContentProps {
  posts: readonly PostListItemDto[];
}

export function BlogListPageContent({ posts }: BlogListPageContentProps) {
  const access = useAccess();
  const canPublish = can(access, PERMISSIONS.blogPosts.publish);
  const canDelete = can(access, PERMISSIONS.blogPosts.delete);
  return (
    <div className={blogListPageContentBlogPage.container}>
      <div className={blogListPageContentBlogPage.intro}>
        <span className={blogListPageContentBlogPage.description}>
          Los artículos del blog: su estado editorial, su publicación y cuánto se leen.
        </span>
        <BoardButton href={getChurchRoutePath("blog", "taxonomy")} variant="outline">
          Categorías y series
        </BoardButton>
        {can(access, PERMISSIONS.blogPosts.create) ? <NewPostButton /> : null}
      </div>
      <BoardCard className={blogListPageContentBlogPage.table}>
        <BoardTableHead columns={POSTS_TABLE_COLUMNS} labels={POSTS_TABLE_HEADERS} />
        {posts.length === 0 ? (
          <p className={blogListPageContentBlogPage.empty}>Todavía no hay artículos.</p>
        ) : (
          <BoardTableList>
            {posts.map((post) => (
              <PostRow canDelete={canDelete} canPublish={canPublish} key={post.id} post={post} />
            ))}
          </BoardTableList>
        )}
      </BoardCard>
    </div>
  );
}
