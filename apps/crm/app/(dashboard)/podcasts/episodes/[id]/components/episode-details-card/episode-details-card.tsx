"use client";

import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormRow,
  BoardFormSection,
  BoardFormSections,
  BoardInput,
} from "@/components/dashboard/board/board-form";
import { ContentChipInput } from "@/components/dashboard/content";
import type { EpisodeFormErrors, EpisodeFormValues } from "../../types";
import { EpisodeCoverField } from "../episode-cover-field";

interface EpisodeDetailsCardProps {
  values: EpisodeFormValues;
  showName: string;
  errors: Pick<EpisodeFormErrors, "general">;
  disabled: boolean;
  onChange: (patch: Partial<EpisodeFormValues>) => void;
}

/** What does not change with the language: season, number, date, guests and cover. */
export function EpisodeDetailsCard({
  values,
  showName,
  errors,
  disabled,
  onChange,
}: EpisodeDetailsCardProps) {
  return (
    <BoardFormCard
      subtitle={`Episodio de «${showName}»: su temporada, número, fecha, invitados y portada.`}
      title="Detalles del episodio"
    >
      <BoardFormSections>
        <BoardFormSection>
          <BoardFormRow columns={3}>
            <BoardInput
              data-testid="episode-season"
              disabled={disabled}
              error={errors.general.season}
              id="episode-season"
              inputMode="numeric"
              label="Temporada (opcional)"
              onChange={(event) => onChange({ season: event.target.value })}
              value={values.season}
            />
            <BoardInput
              data-testid="episode-number"
              disabled={disabled}
              error={errors.general.number}
              id="episode-number"
              inputMode="numeric"
              label="Número (opcional)"
              onChange={(event) => onChange({ number: event.target.value })}
              value={values.number}
            />
            <BoardDateInput
              data-testid="episode-published-on"
              disabled={disabled}
              error={errors.general.publishedOn}
              id="episode-published-on"
              label="Fecha de publicación"
              onValueChange={(value) => onChange({ publishedOn: value })}
              value={values.publishedOn}
            />
          </BoardFormRow>
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <div data-testid="episode-guests">
            <ContentChipInput
              error={errors.general.guests}
              id="episode-guests"
              label="Invitados"
              onValuesChange={(guests) => onChange({ guests })}
              values={values.guests}
              variant="person"
            />
          </div>
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <EpisodeCoverField
            coverMediaId={values.coverMediaId}
            disabled={disabled}
            error={errors.general.cover}
            onChange={(coverMediaId) => onChange({ coverMediaId })}
          />
        </BoardFormSection>
      </BoardFormSections>
    </BoardFormCard>
  );
}
