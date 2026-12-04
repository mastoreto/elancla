import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LivePostOption } from "../../types";

const issuePostOptionNewsletterPage = {
  button: cn(
    "flex w-full items-center gap-3 rounded-2xl bg-card px-3.5 py-2.5 text-left text-sm",
    "shadow-[inset_0_0_0_1px_rgba(42,21,26,0.16)] transition",
    "hover:bg-[var(--granada-50)] disabled:pointer-events-none disabled:opacity-50",
  ),
  title: cn("min-w-0 flex-1 truncate font-medium"),
  icon: cn("size-4 shrink-0 text-primary"),
};

interface IssuePostOptionProps {
  post: LivePostOption;
  disabled: boolean;
  onAdd: () => void;
}

/** A live post that can be added to the issue. */
export function IssuePostOption({ post, disabled, onAdd }: IssuePostOptionProps) {
  return (
    <li>
      <button
        aria-label={`Agregar «${post.title}»`}
        className={issuePostOptionNewsletterPage.button}
        data-testid="issue-post-option"
        disabled={disabled}
        onClick={onAdd}
        type="button"
      >
        <span className={issuePostOptionNewsletterPage.title}>{post.title}</span>
        <Plus aria-hidden="true" className={issuePostOptionNewsletterPage.icon} />
      </button>
    </li>
  );
}
