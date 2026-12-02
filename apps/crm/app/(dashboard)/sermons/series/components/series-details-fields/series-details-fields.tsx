"use client";

import type { SermonSeriesDto } from "@ancla/contracts";
import { BoardFormRow, BoardInput } from "@/components/dashboard/board/board-form";
import type { SeriesFormErrors, SeriesFormValues } from "../../types";
import { SeriesCoverField } from "../series-cover-field";
import { SeriesStats } from "../series-stats";

interface SeriesDetailsFieldsProps {
  values: SeriesFormValues;
  errors: Pick<SeriesFormErrors, "order" | "plannedCount">;
  disabled: boolean;
  /** The saved series, for the figures computed from its sermons; `null` while it is new. */
  series: SermonSeriesDto | null;
  onChange: (patch: Partial<Pick<SeriesFormValues, "order" | "plannedCount" | "cover">>) => void;
}

/** What does not change with the language: planned total, order, cover and the computed figures. */
export function SeriesDetailsFields({
  values,
  errors,
  disabled,
  series,
  onChange,
}: SeriesDetailsFieldsProps) {
  return (
    <>
      <BoardFormRow>
        <BoardInput
          data-testid="series-planned-count"
          disabled={disabled}
          error={errors.plannedCount}
          hint="Cuántos sermones tendrá la serie. Opcional."
          id="series-planned-count"
          inputMode="numeric"
          label="Total previsto"
          onChange={(event) => onChange({ plannedCount: event.target.value })}
          value={values.plannedCount}
        />
        <BoardInput
          data-testid="series-order"
          disabled={disabled}
          error={errors.order}
          hint="Los números más bajos salen primero."
          id="series-order"
          inputMode="numeric"
          label="Orden"
          onChange={(event) => onChange({ order: event.target.value })}
          value={values.order}
        />
      </BoardFormRow>
      <SeriesCoverField
        cover={values.cover}
        disabled={disabled}
        onChange={(cover) => onChange({ cover })}
      />
      {series ? <SeriesStats series={series} /> : null}
    </>
  );
}
