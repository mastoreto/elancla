"use client";

import type { EditorialStatusDto } from "@ancla/contracts";
import { useState } from "react";
import { slugify } from "@/lib/slugify";
import type { SermonFormValues, SermonTranslationValues } from "../../types";
import { toSermonFormValues } from "../../utils/sermonFormValues";

interface UseSermonFormState {
  values: SermonFormValues;
  updateDetails: (patch: Partial<SermonFormValues>) => void;
  updateTranslation: (locale: string, patch: Partial<SermonTranslationValues>) => void;
  /** The slug follows the title until the user types one by hand. */
  updateTitle: (locale: string, title: string) => void;
}

/** The form's values and the three ways the fields change them. */
export function useSermonFormState(
  status: EditorialStatusDto,
  locales: readonly string[],
): UseSermonFormState {
  // With no draft in progress the next one starts from what is published.
  const [values, setValues] = useState<SermonFormValues>(() =>
    toSermonFormValues((status.working ?? status.live)?.snapshot ?? null, locales),
  );

  const updateDetails = (patch: Partial<SermonFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const updateTranslation = (locale: string, patch: Partial<SermonTranslationValues>) =>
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
