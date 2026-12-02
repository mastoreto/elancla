"use client";

import type { PodcastShowDto } from "@ancla/contracts";
import { useState } from "react";
import { slugify } from "@/lib/slugify";
import type { ShowFormValues, ShowTranslationValues } from "../../types";
import { toShowFormValues } from "../../utils/showFormValues";

type ShowDetails = Pick<ShowFormValues, "order" | "cover" | "hostIds">;

interface UseShowFormState {
  values: ShowFormValues;
  updateDetails: (patch: Partial<ShowDetails>) => void;
  updateTranslation: (locale: string, patch: Partial<ShowTranslationValues>) => void;
  /** The slug follows the name until the user types one by hand. */
  updateName: (locale: string, name: string) => void;
}

/** The values of the show form and the ways the fields change them. */
export function useShowFormState(
  show: PodcastShowDto | null,
  locales: readonly string[],
  existingOrders: readonly number[],
): UseShowFormState {
  const [values, setValues] = useState(() => toShowFormValues(show, locales, existingOrders));

  const updateDetails = (patch: Partial<ShowDetails>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const updateTranslation = (locale: string, patch: Partial<ShowTranslationValues>) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, ...patch } },
      };
    });

  const updateName = (locale: string, name: string) =>
    setValues((previous) => {
      const current = previous.translations[locale];
      if (!current) return previous;
      const slug = current.slugEdited ? current.slug : slugify(name);
      return {
        ...previous,
        translations: { ...previous.translations, [locale]: { ...current, name, slug } },
      };
    });

  return { values, updateDetails, updateTranslation, updateName };
}
