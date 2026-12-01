"use client";

import { SERMON_SERIES_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { BoardInput, BoardSelect } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { SermonSeriesOption } from "../../../../types";
import {
  NEW_SERIES_VALUE,
  NO_SERIES_VALUE,
  type SeriesChoice,
  seriesChoiceFromSelectValue,
  seriesChoiceToSelectValue,
} from "../../utils/seriesChoice";

const seriesChoiceFieldSermonsPage = {
  container: cn("flex flex-col gap-3"),
};

interface SeriesChoiceFieldProps {
  series: readonly SermonSeriesOption[];
  value: SeriesChoice;
  onChange: (choice: SeriesChoice) => void;
}

/** No series, one that exists, or a new one that is created along with the sermon. */
export function SeriesChoiceField({ series, value, onChange }: SeriesChoiceFieldProps) {
  const options = [
    { value: NO_SERIES_VALUE, label: "Sin serie" },
    ...series.map(({ id, title }) => ({ value: id, label: title })),
    { value: NEW_SERIES_VALUE, label: "Nueva serie…" },
  ];

  return (
    <div className={seriesChoiceFieldSermonsPage.container}>
      <BoardSelect
        id="new-sermon-series"
        label="Serie (opcional)"
        onValueChange={(selected) => onChange(seriesChoiceFromSelectValue(selected, value))}
        options={options}
        value={seriesChoiceToSelectValue(value)}
      />
      {value.kind === "new" ? (
        <BoardInput
          data-testid="new-sermon-series-title"
          hint="Se crea con este nombre; la completas después en Series."
          id="new-sermon-series-title"
          label="Nombre de la serie nueva"
          maxLength={SERMON_SERIES_TITLE_MAX_LENGTH}
          onChange={(event) => onChange({ kind: "new", title: event.target.value })}
          value={value.title}
        />
      ) : null}
    </div>
  );
}
