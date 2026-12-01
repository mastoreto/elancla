"use client";

import type { SermonSeriesDto } from "@ancla/contracts";
import { useState } from "react";
import { slugify } from "@/lib/slugify";
import type { SeriesFormValues, SeriesTranslationValues } from "../../types";
import { toSeriesFormValues } from "../../utils/seriesFormValues";

type SeriesDetails = Pick<SeriesFormValues, "order" | "plannedCount" | "cover">;

interface UseSeriesFormState {
  values: SeriesFormValues;
  updateDetails: (patch: Partial<SeriesDetails>) => void;
  updateTranslation: (locale: string, patch: Partial<SeriesTranslationValues>) => void;
  /** The slug follows the title until the user types one by hand. */
  updateTitle: (locale: string, title: string) => void;
}

/** The values of the series form and the ways the fields change them. */
export function useSeriesFormState(
  series: SermonSeriesDto | null,
  locales: readonly string[],
  existingOrders: readonly number[],
): UseSeriesFormState {
  const [values, setValues] = useState(() => toSeriesFormValues(series, locales, existingOrders));

  const updateDetails = (patch: Partial<SeriesDetails>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const updateTranslation = (locale: string, patch: Partial<SeriesTranslationValues>) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, ...patch } },
      };
    });

  const updateTitle = (locale: string, title: string) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      const slug = current.slugEdited ? current.slug : slugify(title);
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, title, slug } },
      };
    });

  return { values, updateDetails, updateTranslation, updateTitle };
}
