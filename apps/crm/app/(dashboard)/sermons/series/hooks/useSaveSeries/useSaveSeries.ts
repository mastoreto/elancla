"use client";

import type { SermonSeriesDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import type { SeriesFormValues } from "../../types";
import { toUpdateSeriesBody, toUpsertSeriesBody } from "../../utils/seriesFormValues";
import { useSeriesRequest } from "../useSeriesRequest";

interface UseSaveSeries {
  busy: boolean;
  /** Creates the series or replaces it (with the `version` read); on success it leaves for the list. */
  save: (values: SeriesFormValues) => Promise<void>;
}

/** Saves the series form: POST for a new series, PATCH with the optimistic `version` otherwise. */
export function useSaveSeries(
  series: SermonSeriesDto | null,
  defaultLocale: string,
): UseSaveSeries {
  const router = useRouter();
  const { busy, run } = useSeriesRequest();

  async function save(values: SeriesFormValues): Promise<void> {
    const worked = await run(
      () =>
        series
          ? sermonsApiClient.content["sermon-series"][":id"].$patch({
              param: { id: series.id },
              json: toUpdateSeriesBody(values, defaultLocale, series.version),
            })
          : sermonsApiClient.content["sermon-series"].$post({
              json: toUpsertSeriesBody(values, defaultLocale),
            }),
      series ? "Serie actualizada" : "Serie creada",
    );
    if (worked) router.push(getChurchRoutePath("sermons", "series"));
  }

  return { busy, save };
}
