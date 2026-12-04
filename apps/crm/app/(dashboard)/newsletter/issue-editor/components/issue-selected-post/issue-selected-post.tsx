import { ArrowDown, ArrowUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PostMoveDirection, SelectedPost } from "../../types";

const issueSelectedPostNewsletterPage = {
  row: cn("flex items-center gap-3 rounded-2xl bg-card px-3.5 py-2.5"),
  rowShadow: cn("shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)]"),
  position: cn("w-5 text-center text-xs font-bold text-[var(--tinta-apagada)]"),
  title: cn("min-w-0 flex-1 truncate text-sm font-semibold"),
  unavailable: cn("text-[var(--tinta-apagada)] italic"),
  button: cn(
    "inline-flex size-8 items-center justify-center rounded-full bg-secondary text-foreground",
    "transition hover:bg-[var(--granada-50)] disabled:pointer-events-none disabled:opacity-40",
  ),
  icon: cn("size-4"),
};

interface IssueSelectedPostProps {
  post: SelectedPost;
  /** Zero-based place in the email. */
  index: number;
  isLast: boolean;
  disabled: boolean;
  onMove: (direction: PostMoveDirection) => void;
  onRemove: () => void;
}

/** One highlighted post: its place, title and the buttons to move or drop it. */
export function IssueSelectedPost({
  post,
  index,
  isLast,
  disabled,
  onMove,
  onRemove,
}: IssueSelectedPostProps) {
  return (
    <li
      className={cn(issueSelectedPostNewsletterPage.row, issueSelectedPostNewsletterPage.rowShadow)}
      data-testid="issue-post-selected"
    >
      <span aria-hidden="true" className={issueSelectedPostNewsletterPage.position}>
        {index + 1}
      </span>
      <span
        className={cn(
          issueSelectedPostNewsletterPage.title,
          post.unavailable && issueSelectedPostNewsletterPage.unavailable,
        )}
      >
        {post.title}
      </span>
      <button
        aria-label={`Subir «${post.title}»`}
        className={issueSelectedPostNewsletterPage.button}
        disabled={disabled || index === 0}
        onClick={() => onMove("up")}
        type="button"
      >
        <ArrowUp aria-hidden="true" className={issueSelectedPostNewsletterPage.icon} />
      </button>
      <button
        aria-label={`Bajar «${post.title}»`}
        className={issueSelectedPostNewsletterPage.button}
        disabled={disabled || isLast}
        onClick={() => onMove("down")}
        type="button"
      >
        <ArrowDown aria-hidden="true" className={issueSelectedPostNewsletterPage.icon} />
      </button>
      <button
        aria-label={`Quitar «${post.title}»`}
        className={issueSelectedPostNewsletterPage.button}
        disabled={disabled}
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className={issueSelectedPostNewsletterPage.icon} />
      </button>
    </li>
  );
}
