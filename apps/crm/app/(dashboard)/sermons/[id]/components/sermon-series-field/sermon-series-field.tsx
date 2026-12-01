"use client";

import { SERMON_SERIES_ORDER_MAX } from "@ancla/contracts";
import { BoardFormRow, BoardInput, BoardSelect } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { SermonSeriesOption } from "../../../types";
import type { SermonFormValues } from "../../types";
import { NewSeriesDialog } from "../new-series-dialog";

/** A select cannot hold an empty value, so "no series" travels as this one. */
const NO_SERIES = "none";
const FIRST_POSITION = "1";

const sermonSeriesFieldSermonsPage = {
  container: cn("flex flex-col gap-3"),
  actions: cn("flex"),
};

interface SermonSeriesFieldProps {
  seriesId: string;
  seriesOrder: string;
  series: readonly SermonSeriesOption[];
  defaultLocale: string;
  orderError?: string;
  disabled: boolean;
  onChange: (patch: Partial<Pick<SermonFormValues, "seriesId" | "seriesOrder">>) => void;
  onSeriesCreated: (series: SermonSeriesOption) => void;
}

/** The sermon's series and its position in it, with a shortcut to create a series on the spot. */
export function SermonSeriesField({
  seriesId,
  seriesOrder,
  series,
  defaultLocale,
  orderError,
  disabled,
  onChange,
  onSeriesCreated,
}: SermonSeriesFieldProps) {
  const options = [
    { value: NO_SERIES, label: "Sin serie" },
    ...series.map(({ id, title }) => ({ value: id, label: title })),
  ];
  return (
    <div className={sermonSeriesFieldSermonsPage.container} data-testid="sermon-series">
      <BoardFormRow>
        <BoardSelect
          disabled={disabled}
          id="sermon-series-select"
          label="Serie"
          onValueChange={(value) =>
            value === NO_SERIES
              ? onChange({ seriesId: "", seriesOrder: "" })
              : onChange({ seriesId: value, seriesOrder: seriesOrder || FIRST_POSITION })
          }
          options={options}
          value={seriesId === "" ? NO_SERIES : seriesId}
        />
        {seriesId === "" ? null : (
          <BoardInput
            data-testid="sermon-series-order"
            disabled={disabled}
            error={orderError}
            id="sermon-series-order"
            inputMode="numeric"
            label="Posición en la serie"
            max={SERMON_SERIES_ORDER_MAX}
            min={1}
            onChange={(event) => onChange({ seriesOrder: event.target.value })}
            type="number"
            value={seriesOrder}
          />
        )}
      </BoardFormRow>
      {disabled ? null : (
        <div className={sermonSeriesFieldSermonsPage.actions}>
          <NewSeriesDialog
            defaultLocale={defaultLocale}
            onCreated={(created) => {
              onSeriesCreated(created);
              onChange({ seriesId: created.id, seriesOrder: seriesOrder || FIRST_POSITION });
            }}
          />
        </div>
      )}
    </div>
  );
}
