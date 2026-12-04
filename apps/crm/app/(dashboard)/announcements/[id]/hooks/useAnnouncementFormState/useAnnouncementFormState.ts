"use client";

import type { EditorialStatusDto } from "@ancla/contracts";
import { useState } from "react";
import type { AnnouncementSite } from "../../../types";
import type { AnnouncementFormValues, AnnouncementTranslationValues } from "../../types";
import { toAnnouncementFormValues } from "../../utils/announcementFormValues";

interface UseAnnouncementFormState {
  values: AnnouncementFormValues;
  updateDetails: (patch: Partial<AnnouncementFormValues>) => void;
  updateTranslation: (locale: string, patch: Partial<AnnouncementTranslationValues>) => void;
}

/** The form's values and the two ways the fields change them. */
export function useAnnouncementFormState(
  status: EditorialStatusDto,
  site: AnnouncementSite,
): UseAnnouncementFormState {
  // With no draft in progress the next one starts from what is published.
  const [values, setValues] = useState<AnnouncementFormValues>(() =>
    toAnnouncementFormValues(
      (status.working ?? status.live)?.snapshot ?? null,
      site.locales,
      site.timezone,
    ),
  );

  const updateDetails = (patch: Partial<AnnouncementFormValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const updateTranslation = (locale: string, patch: Partial<AnnouncementTranslationValues>) =>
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
