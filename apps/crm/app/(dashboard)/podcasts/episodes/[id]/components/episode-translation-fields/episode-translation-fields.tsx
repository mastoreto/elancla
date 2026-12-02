"use client";

import {
  PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH,
  PODCAST_EPISODE_TITLE_MAX_LENGTH,
} from "@ancla/contracts";
import {
  BoardFormSection,
  BoardInput,
  BoardTextarea,
} from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { EpisodeTranslationField, EpisodeTranslationValues } from "../../types";

const DESCRIPTION_ROWS = 6;

const episodeTranslationFieldsPodcastsPage = {
  counter: cn("text-right text-xs text-[var(--tinta-apagada)]"),
  counterOver: cn("font-semibold text-primary"),
};

interface EpisodeTranslationFieldsProps {
  /** Suffix of the field ids; unique per language. */
  locale: string;
  values: EpisodeTranslationValues;
  errors: Partial<Record<EpisodeTranslationField, string>>;
  disabled: boolean;
  onChange: (patch: Partial<EpisodeTranslationValues>) => void;
}

/** The fields of one language of an episode: title and plain-text description (it has no slug). */
export function EpisodeTranslationFields({
  locale,
  values,
  errors,
  disabled,
  onChange,
}: EpisodeTranslationFieldsProps) {
  const descriptionOver = values.description.length > PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH;
  return (
    <BoardFormSection>
      <BoardInput
        data-testid="episode-title"
        disabled={disabled}
        error={errors.title}
        id={`episode-title-${locale}`}
        label="Título"
        maxLength={PODCAST_EPISODE_TITLE_MAX_LENGTH}
        onChange={(event) => onChange({ title: event.target.value })}
        value={values.title}
      />
      <BoardTextarea
        data-testid="episode-description"
        disabled={disabled}
        error={errors.description}
        id={`episode-description-${locale}`}
        label="Descripción (texto plano)"
        onChange={(event) => onChange({ description: event.target.value })}
        rows={DESCRIPTION_ROWS}
        value={values.description}
      />
      <span
        aria-live="polite"
        className={cn(
          episodeTranslationFieldsPodcastsPage.counter,
          descriptionOver && episodeTranslationFieldsPodcastsPage.counterOver,
        )}
      >
        {values.description.length}/{PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH}
      </span>
    </BoardFormSection>
  );
}
