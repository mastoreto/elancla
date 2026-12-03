"use client";

import {
  BLOG_POST_SEO_DESCRIPTION_MAX_LENGTH,
  BLOG_POST_SEO_TITLE_MAX_LENGTH,
} from "@ancla/contracts";
import {
  BoardFormSection,
  BoardInput,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { PostTranslationField, PostTranslationValues } from "../../types";

const SEO_DESCRIPTION_ROWS = 3;

const postSeoFieldsBlogPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface PostSeoFieldsProps {
  /** Prefix of the field ids; unique per language. */
  locale: string;
  values: PostTranslationValues;
  errors: Partial<Record<PostTranslationField, string>>;
  disabled: boolean;
  onChange: (patch: Partial<PostTranslationValues>) => void;
}

/** How one language of a post shows in search results and shares. */
export function PostSeoFields({ locale, values, errors, disabled, onChange }: PostSeoFieldsProps) {
  const seoOver = values.seoDescription.length > BLOG_POST_SEO_DESCRIPTION_MAX_LENGTH;
  return (
    <BoardFormSection>
      <BoardInput
        data-testid="post-seo-title"
        disabled={disabled}
        error={errors.seoTitle}
        id={`post-seo-title-${locale}`}
        label="Título SEO (opcional)"
        maxLength={BLOG_POST_SEO_TITLE_MAX_LENGTH}
        onChange={(event) => onChange({ seoTitle: event.target.value })}
        value={values.seoTitle}
      />
      <BoardTextarea
        data-testid="post-seo-description"
        disabled={disabled}
        error={errors.seoDescription}
        id={`post-seo-description-${locale}`}
        label="Descripción SEO (opcional)"
        onChange={(event) => onChange({ seoDescription: event.target.value })}
        rows={SEO_DESCRIPTION_ROWS}
        value={values.seoDescription}
      />
      <span
        aria-live="polite"
        className={cn(postSeoFieldsBlogPage.counter, seoOver && postSeoFieldsBlogPage.counterOver)}
      >
        {values.seoDescription.length}/{BLOG_POST_SEO_DESCRIPTION_MAX_LENGTH}
      </span>
    </BoardFormSection>
  );
}
