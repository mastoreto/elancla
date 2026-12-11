"use client";

import {
  type ChallengeDevotionalKind,
  DEVOTIONAL_EXCERPT_MAX_LENGTH,
  DEVOTIONAL_SEO_DESCRIPTION_MAX_LENGTH,
  DEVOTIONAL_SLUG_MAX_LENGTH,
  DEVOTIONAL_TITLE_MAX_LENGTH,
} from "@ancla/contracts";
import { BlogEditor } from "@/components/content/blog-editor";
import {
  BoardFormSection,
  BoardInput,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { DevotionalTranslationField, DevotionalTranslationValues } from "../../types";

const EXCERPT_ROWS = 3;

const devotionalTranslationFieldsChallengesPage = {
  bodyLabel: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
};

interface DevotionalTranslationFieldsProps {
  locale: string;
  kind: ChallengeDevotionalKind;
  values: DevotionalTranslationValues;
  errors: Partial<Record<DevotionalTranslationField, string>>;
  disabled: boolean;
  slugLocked: boolean;
  onTitleChange: (title: string) => void;
  onChange: (patch: Partial<DevotionalTranslationValues>) => void;
}

/** One language of a devotional: title, slug, excerpt, body (an article only) and search description. */
export function DevotionalTranslationFields({
  locale,
  kind,
  values,
  errors,
  disabled,
  slugLocked,
  onTitleChange,
  onChange,
}: DevotionalTranslationFieldsProps) {
  return (
    <BoardFormSection>
      <BoardInput
        data-testid="devotional-title"
        disabled={disabled}
        error={errors.title}
        id={`devotional-title-${locale}`}
        label="Título"
        maxLength={DEVOTIONAL_TITLE_MAX_LENGTH}
        onChange={(event) => onTitleChange(event.target.value)}
        value={values.title}
      />
      <BoardInput
        disabled={disabled || slugLocked}
        error={errors.slug}
        hint={
          slugLocked
            ? "Este idioma ya está publicado: su slug es parte de la dirección y no puede cambiar."
            : "La dirección del devocional. Se genera desde el título."
        }
        id={`devotional-slug-${locale}`}
        label="Slug"
        maxLength={DEVOTIONAL_SLUG_MAX_LENGTH}
        onChange={(event) => onChange({ slug: event.target.value, slugEdited: true })}
        value={values.slug}
      />
      <BoardTextarea
        disabled={disabled}
        id={`devotional-excerpt-${locale}`}
        label="Extracto (opcional)"
        maxLength={DEVOTIONAL_EXCERPT_MAX_LENGTH}
        onChange={(event) => onChange({ excerpt: event.target.value })}
        rows={EXCERPT_ROWS}
        value={values.excerpt}
      />
      {kind === "article" ? (
        <div data-testid="devotional-body">
          <span className={devotionalTranslationFieldsChallengesPage.bodyLabel}>Devocional</span>
          <BlogEditor
            disabled={disabled}
            hasError={Boolean(errors.body)}
            onChange={(body) => onChange({ body })}
            value={values.body}
          />
        </div>
      ) : null}
      <BoardInput
        disabled={disabled}
        hint="Para buscadores y al compartir; si falta se usa el extracto."
        id={`devotional-seo-${locale}`}
        label="Descripción para buscadores (opcional)"
        maxLength={DEVOTIONAL_SEO_DESCRIPTION_MAX_LENGTH}
        onChange={(event) => onChange({ seoDescription: event.target.value })}
        value={values.seoDescription}
      />
    </BoardFormSection>
  );
}
