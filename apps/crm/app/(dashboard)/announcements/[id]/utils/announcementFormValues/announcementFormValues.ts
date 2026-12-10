import { type AnnouncementTranslation, announcementSnapshot } from "@ancla/contracts";
import { isoToZonedLocal, zonedLocalToIso } from "@ancla/utils";
import type { AnnouncementFormValues, AnnouncementTranslationValues } from "../../types";

function emptyTranslation(): AnnouncementTranslationValues {
  return { title: "", body: "", buttonLabel: "" };
}

function fromStored(stored: AnnouncementTranslation): AnnouncementTranslationValues {
  return { title: stored.title, body: stored.body, buttonLabel: stored.buttonLabel ?? "" };
}

function blankForm(locales: readonly string[]): AnnouncementFormValues {
  return {
    translations: Object.fromEntries(locales.map((locale) => [locale, emptyTranslation()])),
    startsAt: "",
    endsAt: "",
    priority: "",
    linkUrl: "",
    imageMediaId: "",
    theme: "classic",
  };
}

/**
 * The form state for every language: what the snapshot holds, blank for the rest. The dates are
 * shown on the wall clock of `timeZone`, the organization's.
 */
export function toAnnouncementFormValues(
  snapshot: Record<string, unknown> | null,
  locales: readonly string[],
  timeZone: string,
): AnnouncementFormValues {
  const parsed = snapshot ? announcementSnapshot.safeParse(snapshot) : null;
  if (!parsed?.success) return blankForm(locales);
  const stored = parsed.data;
  return {
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = stored.translations[locale];
        return [locale, translation ? fromStored(translation) : emptyTranslation()];
      }),
    ),
    startsAt: isoToZonedLocal(stored.startsAt, timeZone),
    endsAt: isoToZonedLocal(stored.endsAt, timeZone),
    priority: String(stored.priority),
    linkUrl: stored.linkUrl ?? "",
    imageMediaId: stored.imageMediaId ?? "",
    theme: stored.theme ?? "classic",
  };
}

function isTranslationBlank(values: AnnouncementTranslationValues): boolean {
  return (
    values.title.trim() === "" && values.body.trim() === "" && values.buttonLabel.trim() === ""
  );
}

function toTranslationInput(values: AnnouncementTranslationValues): Record<string, unknown> {
  const buttonLabel = values.buttonLabel.trim();
  return {
    title: values.title.trim(),
    body: values.body.trim(),
    ...(buttonLabel ? { buttonLabel } : {}),
  };
}

/** A date that is blank or not a real wall-clock time is left out: the schema then reports it. */
function toInstant(local: string, timeZone: string): string | undefined {
  if (local === "") return undefined;
  try {
    return zonedLocalToIso(local, timeZone);
  } catch {
    return undefined;
  }
}

/** The languages that still have no title (a blank language is not sent). */
export function incompleteAnnouncementLocales(
  values: AnnouncementFormValues,
  locales: readonly string[],
): string[] {
  return locales.filter((locale) => (values.translations[locale]?.title ?? "").trim() === "");
}

/**
 * The snapshot to send, with exactly the keys the API's strict schema knows. The default language
 * always goes (the API requires it); a blank translation of any other language is left out so it
 * does not fail validation. The dates go as instants, read on the wall clock of `timeZone`.
 */
export function toAnnouncementSnapshot(
  values: AnnouncementFormValues,
  defaultLocale: string,
  timeZone: string,
): Record<string, unknown> {
  const translations = Object.entries(values.translations)
    .filter(([locale, translation]) => locale === defaultLocale || !isTranslationBlank(translation))
    .map(([locale, translation]) => [locale, toTranslationInput(translation)] as const);
  const startsAt = toInstant(values.startsAt, timeZone);
  const endsAt = toInstant(values.endsAt, timeZone);
  const priority = values.priority.trim();
  const linkUrl = values.linkUrl.trim();
  return {
    translations: Object.fromEntries(translations),
    ...(startsAt ? { startsAt } : {}),
    ...(endsAt ? { endsAt } : {}),
    ...(priority ? { priority: Number(priority) } : {}),
    ...(linkUrl ? { linkUrl } : {}),
    ...(values.imageMediaId ? { imageMediaId: values.imageMediaId } : {}),
    // Classic is the absence of a theme: older announcements and this one look the same.
    ...(values.theme === "classic" ? {} : { theme: values.theme }),
  };
}
