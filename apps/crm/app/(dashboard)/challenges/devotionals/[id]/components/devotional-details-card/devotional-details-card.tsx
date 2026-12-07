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
import type { DevotionalFormErrors, DevotionalFormValues } from "../../types";

const devotionalDetailsCardChallengesPage = {
  author: cn("flex flex-col gap-2"),
  error: cn("text-[13px] text-primary"),
};

interface DevotionalDetailsCardProps {
  values: DevotionalFormValues;
  errors: DevotionalFormErrors["details"];
  showErrors: boolean;
  authors: readonly AuthorOption[];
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
  canAddAuthor,
  defaultLocale,
  disabled,
  onChange,
  onAuthorCreated,
}: DevotionalDetailsCardProps) {
  const shown = showErrors ? errors : {};
  return (
    <BoardFormCard
      subtitle="Cuándo sale, qué se lee y quién lo escribió. Se muestra a partir de la fecha de publicación."
      title="Datos del devocional"
    >
      <BoardFormSections>
        <BoardFormRow columns={3}>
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
          <BoardInput
            data-testid="devotional-publish-at"
            disabled={disabled}
            error={shown.publishAt}
            id="devotional-publish-at"
            label="Publicación"
            onChange={(event) => onChange({ publishAt: event.target.value })}
            type="datetime-local"
            value={values.publishAt}
          />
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
        </BoardFormRow>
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
