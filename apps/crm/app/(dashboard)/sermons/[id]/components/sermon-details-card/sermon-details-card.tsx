"use client";

import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import {
  BoardFormCard,
  BoardFormDivider,
  BoardFormRow,
  BoardFormSection,
  BoardFormSections,
  BoardSelect,
  BoardSwitchRow,
} from "@/components/dashboard/board/board-form";
import type { SermonSeriesOption } from "../../../types";
import type { SermonFormErrors, SermonFormOptions, SermonFormValues } from "../../types";
import { PassagesEditor } from "../passages-editor";
import { SermonAttachmentsField } from "../sermon-attachments-field";
import { SermonCoverField } from "../sermon-cover-field";
import { SermonSeriesField } from "../sermon-series-field";

/** A select cannot hold an empty value, so "no preacher" travels as this one. */
const NO_PREACHER = "none";

interface SermonDetailsCardProps {
  values: SermonFormValues;
  preachers: SermonFormOptions["preachers"];
  series: readonly SermonSeriesOption[];
  defaultLocale: string;
  errors: Pick<SermonFormErrors, "general" | "passages">;
  disabled: boolean;
  onChange: (patch: Partial<SermonFormValues>) => void;
  onSeriesCreated: (series: SermonSeriesOption) => void;
}

/** What does not change with the language: preacher, series, date, passages, cover and PDFs. */
export function SermonDetailsCard({
  values,
  preachers,
  series,
  defaultLocale,
  errors,
  disabled,
  onChange,
  onSeriesCreated,
}: SermonDetailsCardProps) {
  const preacherOptions = [
    { value: NO_PREACHER, label: "Sin predicador" },
    ...preachers.map((person) => ({ value: person.id, label: person.name })),
  ];
  return (
    <BoardFormCard
      subtitle="Quién predicó, cuándo, sobre qué pasajes, en qué serie, su portada y sus archivos."
      title="Detalles del sermón"
    >
      <BoardFormSections>
        <BoardFormSection>
          <BoardFormRow>
            <div data-testid="sermon-preacher">
              <BoardSelect
                disabled={disabled}
                error={errors.general.preacherProfileId}
                hint={
                  preachers.length === 0
                    ? "No hay predicadores: marca a una persona como «Predicador» en Sitio web → Personas."
                    : undefined
                }
                id="sermon-preacher"
                label="Predicador"
                onValueChange={(value) =>
                  onChange({ preacherProfileId: value === NO_PREACHER ? "" : value })
                }
                options={preacherOptions}
                value={values.preacherProfileId === "" ? NO_PREACHER : values.preacherProfileId}
              />
            </div>
            <BoardDateInput
              data-testid="sermon-preached-on"
              disabled={disabled}
              error={errors.general.preachedOn}
              id="sermon-preached-on"
              label="Fecha en que se predicó"
              onValueChange={(value) => onChange({ preachedOn: value })}
              value={values.preachedOn}
            />
          </BoardFormRow>
          <SermonSeriesField
            defaultLocale={defaultLocale}
            disabled={disabled}
            onChange={onChange}
            onSeriesCreated={onSeriesCreated}
            orderError={errors.general.seriesOrder}
            series={series}
            seriesId={values.seriesId}
            seriesOrder={values.seriesOrder}
          />
          <BoardSwitchRow
            checked={values.featured}
            disabled={disabled}
            hint="Aparece en el bloque principal de la página de sermones."
            onCheckedChange={(featured) => onChange({ featured })}
            title="Sermón destacado"
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <PassagesEditor
            disabled={disabled}
            error={errors.general.passages}
            errors={errors.passages}
            onChange={(passages) => onChange({ passages })}
            passages={values.passages}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <SermonCoverField
            coverMediaId={values.coverMediaId}
            disabled={disabled}
            error={errors.general.cover}
            onChange={(coverMediaId) => onChange({ coverMediaId })}
          />
        </BoardFormSection>
        <BoardFormDivider />
        <BoardFormSection>
          <SermonAttachmentsField
            attachments={values.attachments}
            disabled={disabled}
            error={errors.general.attachments}
            onChange={(attachments) => onChange({ attachments })}
          />
        </BoardFormSection>
      </BoardFormSections>
    </BoardFormCard>
  );
}
