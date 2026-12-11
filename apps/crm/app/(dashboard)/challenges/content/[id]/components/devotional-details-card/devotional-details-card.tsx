"use client";

import { DEVOTIONAL_DAY_MAX, DEVOTIONAL_READING_MINUTES_MAX } from "@ancla/contracts";
import { NewAuthorSheet } from "@/components/content/new-author-sheet";
import { PassageRow, validatePassage } from "@/components/content/passage-row";
import {
  BoardFormCard,
  BoardFormRow,
  BoardFormSections,
  BoardInput,
  BoardSelect,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import { CoverField } from "../../../../components/cover-field";
import type { AuthorOption } from "../../../../types";
import { formatReleaseAt } from "../../../../utils/formatReleaseAt";
import type { DevotionalFormErrors, DevotionalFormValues, LinkableArticle } from "../../types";

/** The select's value for "no article"; a select cannot hold an empty option. */
const NO_ARTICLE = "none";

const devotionalDetailsCardChallengesPage = {
  author: cn("flex flex-col gap-2"),
  error: cn("text-[13px] text-primary"),
  release: cn("text-[13.5px] text-[var(--tinta-suave)]"),
};

interface DevotionalDetailsCardProps {
  values: DevotionalFormValues;
  errors: DevotionalFormErrors["details"];
  showErrors: boolean;
  authors: readonly AuthorOption[];
  /** The articles of the edition a quiz can be about. */
  articles: readonly LinkableArticle[];
  /** When the saved day goes out, from the edition's release settings; null before it has a day. */
  releaseAt: string | null;
  /** The day that `releaseAt` was computed for: a different one in the form is not saved yet. */
  savedDay: number | null;
  timezone: string;
  canAddAuthor: boolean;
  defaultLocale: string;
  disabled: boolean;
  onChange: (patch: Partial<DevotionalFormValues>) => void;
  onAuthorCreated: (author: AuthorOption) => void;
}

/** Day, passage, author, publication date, reading time and cover of a devotional. */
export function DevotionalDetailsCard({
  values,
  errors,
  showErrors,
  authors,
  articles,
  releaseAt,
  savedDay,
  timezone,
  canAddAuthor,
  defaultLocale,
  disabled,
  onChange,
  onAuthorCreated,
}: DevotionalDetailsCardProps) {
  const shown = showErrors ? errors : {};
  const isQuiz = values.kind === "quiz";
  const releaseText =
    releaseAt !== null && values.day === String(savedDay)
      ? `Se libera el ${formatReleaseAt(releaseAt, timezone)}.`
      : "Guarda el borrador para ver cuándo se libera.";
  return (
    <BoardFormCard
      subtitle="Qué día de la edición es, qué se lee y quién lo escribió. Se libera según la configuración de la edición."
      title="Datos del devocional"
    >
      <BoardFormSections>
        <BoardFormRow columns={2}>
          <BoardInput
            disabled={disabled}
            error={shown.day}
            id="devotional-day"
            inputMode="numeric"
            label="Día"
            max={DEVOTIONAL_DAY_MAX}
            min={1}
            onChange={(event) => onChange({ day: event.target.value })}
            type="number"
            value={values.day}
          />
          {isQuiz ? null : (
            <BoardInput
              disabled={disabled}
              error={shown.readingMinutes}
              hint="Vacío: se calcula del texto."
              id="devotional-reading-minutes"
              inputMode="numeric"
              label="Minutos de lectura"
              max={DEVOTIONAL_READING_MINUTES_MAX}
              min={1}
              onChange={(event) => onChange({ readingMinutes: event.target.value })}
              type="number"
              value={values.readingMinutes}
            />
          )}
        </BoardFormRow>
        <p
          className={devotionalDetailsCardChallengesPage.release}
          data-testid="devotional-release-at"
        >
          {releaseText}
        </p>
        {isQuiz ? (
          <BoardSelect
            disabled={disabled}
            hint="Opcional: el artículo de esta edición sobre el que son las preguntas."
            id="devotional-linked"
            label="Vinculado al artículo"
            onValueChange={(id) => onChange({ linkedDevotionalId: id === NO_ARTICLE ? "" : id })}
            options={[
              { value: NO_ARTICLE, label: "Sin vincular" },
              ...articles.map((article) => ({ value: article.id, label: article.title })),
            ]}
            value={values.linkedDevotionalId || NO_ARTICLE}
          />
        ) : null}
        <div className={devotionalDetailsCardChallengesPage.author}>
          <BoardSelect
            disabled={disabled}
            error={shown.authorProfileId}
            id="devotional-author"
            label="Autor"
            onValueChange={(authorProfileId) => onChange({ authorProfileId })}
            options={authors.map((author) => ({ value: author.id, label: author.name }))}
            placeholder="Elige el autor"
            value={values.authorProfileId}
          />
          {canAddAuthor && !disabled ? (
            <NewAuthorSheet
              context="devotional-author"
              defaultLocale={defaultLocale}
              onCreated={onAuthorCreated}
            />
          ) : null}
        </div>
        <PassageRow
          disabled={disabled}
          errors={showErrors ? validatePassage(values.passage) : {}}
          onChange={(patch) => onChange({ passage: { ...values.passage, ...patch } })}
          onRemove={() => onChange({ passage: { ...values.passage, book: "", chapter: "" } })}
          passage={values.passage}
          position={1}
        />
        {shown.passage ? (
          <p className={devotionalDetailsCardChallengesPage.error}>{shown.passage}</p>
        ) : null}
        <CoverField
          coverAlt={values.coverAlt}
          coverName={values.coverName}
          disabled={disabled}
          id="devotional-cover"
          onChange={onChange}
        />
      </BoardFormSections>
    </BoardFormCard>
  );
}
