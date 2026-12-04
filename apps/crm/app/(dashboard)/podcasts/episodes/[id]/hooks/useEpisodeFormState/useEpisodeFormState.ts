"use client";

import type { EditorialStatusDto } from "@ancla/contracts";
import { useState } from "react";
import type { EpisodeFormValues, EpisodeTranslationValues } from "../../types";
import { toEpisodeFormValues } from "../../utils/episodeFormValues";

interface UseEpisodeFormState {
  values: EpisodeFormValues;
  updateDetails: (patch: Partial<EpisodeFormValues>) => void;
  updateTranslation: (locale: string, patch: Partial<EpisodeTranslationValues>) => void;
}

/** The form's values and the two ways the fields change them. */
export function useEpisodeFormState(
  status: EditorialStatusDto,
  locales: readonly string[],
): UseEpisodeFormState {
  // With no draft in progress the next one starts from what is published.
  const [values, setValues] = useState<EpisodeFormValues>(() =>
    toEpisodeFormValues((status.working ?? status.live)?.snapshot ?? null, locales),
  );

  const updateDetails = (patch: Partial<EpisodeFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const updateTranslation = (locale: string, patch: Partial<EpisodeTranslationValues>) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, ...patch } },
      };
    });

  return { values, updateDetails, updateTranslation };
}
