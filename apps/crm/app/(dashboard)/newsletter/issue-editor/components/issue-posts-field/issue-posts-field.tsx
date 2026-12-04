import { NEWSLETTER_ISSUE_POSTS_MAX_COUNT } from "@ancla/contracts";
import { cn } from "@/lib/utils";
import type { LivePostOption, PostMoveDirection, SelectedPost } from "../../types";
import { IssuePostOption } from "../issue-post-option";
import { IssueSelectedPost } from "../issue-selected-post";

const UNAVAILABLE_TITLE = "Artículo que ya no está disponible";

const issuePostsFieldNewsletterPage = {
  container: cn("flex flex-col gap-3"),
  header: cn("flex items-baseline justify-between gap-3"),
  title: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  count: cn("text-xs text-[var(--tinta-apagada)]"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
  list: cn("flex flex-col gap-2"),
  options: cn("flex max-h-64 flex-col gap-2 overflow-y-auto pr-1"),
  empty: cn("text-[13px] text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
};

interface IssuePostsFieldProps {
  /** Every live post the church has. */
  livePosts: readonly LivePostOption[];
  /** Ids of the highlighted posts, in order. */
  postIds: readonly string[];
  disabled: boolean;
  error?: string;
  onAdd: (postId: string) => void;
  onRemove: (postId: string) => void;
  onMove: (index: number, direction: PostMoveDirection) => void;
}

/** A highlighted post that is no longer among the live ones keeps its place so it can be removed. */
function resolveSelected(postId: string, livePosts: readonly LivePostOption[]): SelectedPost {
  const found = livePosts.find((post) => post.id === postId);
  return found
    ? { ...found, unavailable: false }
    : { id: postId, title: UNAVAILABLE_TITLE, unavailable: true };
}

/** Choose and order up to six live blog posts to highlight in the email. */
export function IssuePostsField({
  livePosts,
  postIds,
  disabled,
  error,
  onAdd,
  onRemove,
  onMove,
}: IssuePostsFieldProps) {
  const selected = postIds.map((id) => resolveSelected(id, livePosts));
  const available = livePosts.filter((post) => !postIds.includes(post.id));
  const full = postIds.length >= NEWSLETTER_ISSUE_POSTS_MAX_COUNT;
  return (
    <div className={issuePostsFieldNewsletterPage.container}>
      <div className={issuePostsFieldNewsletterPage.header}>
        <b className={issuePostsFieldNewsletterPage.title}>Artículos destacados</b>
        <span aria-live="polite" className={issuePostsFieldNewsletterPage.count}>
          {postIds.length}/{NEWSLETTER_ISSUE_POSTS_MAX_COUNT}
        </span>
      </div>
      <p className={issuePostsFieldNewsletterPage.hint}>
        Opcional. Artículos publicados del blog, en el orden en que salen en el correo.
      </p>
      {selected.length > 0 ? (
        <ol aria-label="Artículos elegidos" className={issuePostsFieldNewsletterPage.list}>
          {selected.map((post, index) => (
            <IssueSelectedPost
              disabled={disabled}
              index={index}
              isLast={index === selected.length - 1}
              key={post.id}
              onMove={(direction) => onMove(index, direction)}
              onRemove={() => onRemove(post.id)}
              post={post}
            />
          ))}
        </ol>
      ) : null}
      {error ? <p className={issuePostsFieldNewsletterPage.error}>{error}</p> : null}
      {available.length > 0 ? (
        <ul aria-label="Artículos disponibles" className={issuePostsFieldNewsletterPage.options}>
          {available.map((post) => (
            <IssuePostOption
              disabled={disabled || full}
              key={post.id}
              onAdd={() => onAdd(post.id)}
              post={post}
            />
          ))}
        </ul>
      ) : (
        <p className={issuePostsFieldNewsletterPage.empty}>
          {livePosts.length === 0
            ? "Todavía no hay artículos publicados en el blog."
            : "Ya elegiste todos los artículos disponibles."}
        </p>
      )}
    </div>
  );
}
