import type { PostListItemDto } from "@ancla/contracts";
import Link from "next/link";
import {
  BoardTableRow,
  boardTableRaisedClass,
  boardTableRowLinkClass,
} from "@/components/dashboard/board/board-table";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { stateLabel, stateTone } from "@/components/editorial/editorial-status-bar";
import { getChurchRoutePath } from "@/lib/church";
import { formatCount, formatShortDate } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { PostRowActions } from "./components/post-row-actions";
import { postRowFacts } from "./utils/post-row-facts";

/** Shared by the table head and every row so the columns stay aligned. */
export const POSTS_TABLE_COLUMNS = "minmax(0,2.2fr) minmax(0,1.3fr) 96px 90px 96px 220px";
export const POSTS_TABLE_HEADERS = [
  "Título · Autor",
  "Estado",
  "Publicado",
  "Revisiones",
  "Visitas (30 d)",
  "Acciones",
];

const postRowBlogPage = {
  main: cn("flex min-w-0 basis-full flex-col gap-0.5 sm:basis-auto"),
  title: cn("truncate text-[15px] font-bold", boardTableRowLinkClass),
  untitled: cn("font-normal text-[var(--tinta-apagada)]"),
  meta: cn("truncate text-[12.5px] text-[var(--tinta-apagada)]"),
  states: cn("flex flex-wrap items-center gap-1.5"),
  muted: cn("text-[13px] text-[var(--tinta-suave)] tabular-nums"),
  views: cn("flex flex-col text-[13px] tabular-nums"),
  viewsTotal: cn("text-[11.5px] text-[var(--tinta-apagada)]"),
  actions: cn("basis-full sm:basis-auto", boardTableRaisedClass),
};

interface PostRowProps {
  post: PostListItemDto;
  canPublish: boolean;
  canDelete: boolean;
}

/** One post of the table: title and author, state, publication, revision, views and actions. */
export function PostRow({ post, canPublish, canDelete }: PostRowProps) {
  const { live, working } = post;
  const facts = postRowFacts(post);
  const editHref = getChurchRoutePath("blog", post.id);
  const meta = [post.author?.name, post.category?.name].filter(Boolean).join(" · ");
  return (
    <BoardTableRow columns={POSTS_TABLE_COLUMNS} data-testid="post-row">
      <div className={postRowBlogPage.main}>
        <Link
          className={cn(postRowBlogPage.title, !post.title && postRowBlogPage.untitled)}
          href={editHref}
        >
          {post.title ?? "Sin título"}
        </Link>
        <span className={postRowBlogPage.meta}>{meta || "Sin autor"}</span>
      </div>
      <span className={postRowBlogPage.states}>
        {live ? (
          <StatusPill tone={stateTone(live.state)}>{stateLabel(live.state)}</StatusPill>
        ) : null}
        {working ? (
          <StatusPill tone={stateTone(working.state)}>
            {live ? `Nueva versión: ${stateLabel(working.state)}` : stateLabel(working.state)}
          </StatusPill>
        ) : null}
        {live || working ? null : <StatusPill tone="ink">Borrador</StatusPill>}
      </span>
      <span className={postRowBlogPage.muted}>{formatShortDate(facts.publishedOn)}</span>
      <span className={postRowBlogPage.muted} title="Número de la versión actual">
        {facts.revision === null ? "—" : `v${facts.revision}`}
      </span>
      <span className={postRowBlogPage.views}>
        <b title="Vistas en 30 días">{formatCount(post.views30d)}</b>
        <span className={postRowBlogPage.viewsTotal}>{formatCount(post.viewsTotal)} en total</span>
      </span>
      <div className={postRowBlogPage.actions}>
        <PostRowActions
          canDelete={canDelete}
          canPublish={canPublish}
          editHref={editHref}
          facts={facts}
          postId={post.id}
          publicUrl={post.publicUrl}
          title={post.title}
        />
      </div>
    </BoardTableRow>
  );
}
