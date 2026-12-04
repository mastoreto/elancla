"use client";

import { NEWSLETTER_ISSUE_POSTS_MAX_COUNT, type NewsletterIssueDto } from "@ancla/contracts";
import { useMemo, useState } from "react";
import type { IssueFormValues, IssueTranslationValues, PostMoveDirection } from "../../types";
import { hasUnsavedIssueChanges, toIssueFormValues } from "../../utils/issueFormValues";
import { addPostId, movePostId, removePostId } from "../../utils/issuePostOrder";

interface UseIssueFormState {
  values: IssueFormValues;
  /** True when the form differs from the saved issue. */
  dirty: boolean;
  updateTranslation: (locale: string, patch: Partial<IssueTranslationValues>) => void;
  addPost: (postId: string) => void;
  removePost: (postId: string) => void;
  movePost: (index: number, direction: PostMoveDirection) => void;
}

/** The values of the issue form and the ways the fields change them. */
export function useIssueFormState(
  issue: NewsletterIssueDto | null,
  locales: readonly string[],
): UseIssueFormState {
  const initial = useMemo(() => toIssueFormValues(issue, locales), [issue, locales]);
  const [values, setValues] = useState(initial);

  const updateTranslation = (locale: string, patch: Partial<IssueTranslationValues>) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, ...patch } },
      };
    });

  const setPostIds = (change: (postIds: string[]) => string[]) =>
    setValues((previous) => ({ ...previous, postIds: change(previous.postIds) }));

  return {
    values,
    dirty: hasUnsavedIssueChanges(initial, values),
    updateTranslation,
    addPost: (postId) =>
      setPostIds((ids) => addPostId(ids, postId, NEWSLETTER_ISSUE_POSTS_MAX_COUNT)),
    removePost: (postId) => setPostIds((ids) => removePostId(ids, postId)),
    movePost: (index, direction) => setPostIds((ids) => movePostId(ids, index, direction)),
  };
}
