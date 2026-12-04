import type {
  AnnouncementSnapshot,
  AnnouncementTranslation,
} from "@ancla/contracts";

export interface PickedAnnouncementTranslation {
  locale: string;
  translation: AnnouncementTranslation;
}

/** The requested language, or the default one when the announcement lacks it; `null` if it has neither. */
export function pickAnnouncementTranslation(
  snapshot: Pick<AnnouncementSnapshot, "translations">,
  { locale, defaultLocale }: { locale: string; defaultLocale: string },
): PickedAnnouncementTranslation | null {
  for (const candidate of [locale, defaultLocale]) {
    const translation = snapshot.translations[candidate];
    if (translation) return { locale: candidate, translation };
  }
  return null;
}
