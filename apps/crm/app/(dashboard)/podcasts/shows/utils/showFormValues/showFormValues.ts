import {
  BLOG_SLUG_PATTERN,
  PODCAST_SHOW_DESCRIPTION_MAX_LENGTH,
  PODCAST_SHOW_HOSTS_MAX_COUNT,
  PODCAST_SHOW_NAME_MAX_LENGTH,
  PODCAST_SHOW_ORDER_MAX_VALUE,
  PODCAST_SHOW_SLUG_MAX_LENGTH,
  type PodcastShowDto,
  type UpdatePodcastShowBody,
  type UpsertPodcastShowBody,
} from "@ancla/contracts";
import type { ShowField, ShowFormErrors, ShowFormValues, ShowTranslationValues } from "../../types";

const INTEGER_PATTERN = /^\d+$/;

const FIELD_MESSAGES = {
  name: `Escribe un nombre de hasta ${PODCAST_SHOW_NAME_MAX_LENGTH} caracteres.`,
  slug: "Usa solo minúsculas, números y guiones, sin guiones al inicio, al final ni repetidos.",
  description: `La descripción admite hasta ${PODCAST_SHOW_DESCRIPTION_MAX_LENGTH} caracteres.`,
} satisfies Record<ShowField, string>;
const ORDER_MESSAGE = `Un número entero entre 0 y ${PODCAST_SHOW_ORDER_MAX_VALUE}.`;
const HOSTS_MESSAGE = `Hasta ${PODCAST_SHOW_HOSTS_MAX_COUNT} conductores.`;

function emptyTranslation(): ShowTranslationValues {
  return { name: "", slug: "", slugEdited: false, description: "" };
}

/** The order that places a new show after the existing ones. */
export function nextShowOrder(existingOrders: readonly number[]): number {
  return existingOrders.length === 0 ? 0 : Math.max(...existingOrders) + 1;
}

/** The form state for every language: what the show holds, blank for the rest. */
export function toShowFormValues(
  show: PodcastShowDto | null,
  locales: readonly string[],
  existingOrders: readonly number[] = [],
): ShowFormValues {
  return {
    order: String(show?.order ?? nextShowOrder(existingOrders)),
    cover: show?.cover ?? null,
    hostIds: show?.hosts.map((host) => host.id) ?? [],
    translations: Object.fromEntries(
      locales.map((locale) => {
        const stored = show?.translations[locale];
        return [
          locale,
          stored
            ? {
                name: stored.name,
                slug: stored.slug,
                slugEdited: true,
                description: stored.description ?? "",
              }
            : emptyTranslation(),
        ];
      }),
    ),
  };
}

function isBlank(values: ShowTranslationValues): boolean {
  return values.name.trim() === "" && values.slug.trim() === "" && values.description.trim() === "";
}

/** The languages that still have no name (a blank language is not sent). */
export function incompleteShowLocales(
  values: ShowFormValues,
  locales: readonly string[],
): string[] {
  return locales.filter((locale) => (values.translations[locale]?.name ?? "").trim() === "");
}

function isSent(locale: string, values: ShowTranslationValues, defaultLocale: string): boolean {
  return locale === defaultLocale || !isBlank(values);
}

function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  return INTEGER_PATTERN.test(trimmed) ? Number(trimmed) : null;
}

/** The body to send; the order is only a valid number once `validateShowForm` passed. */
export function toUpsertShowBody(
  values: ShowFormValues,
  defaultLocale: string,
): UpsertPodcastShowBody {
  const sent = Object.entries(values.translations).filter(([locale, translation]) =>
    isSent(locale, translation, defaultLocale),
  );
  return {
    coverMediaId: values.cover?.id ?? null,
    order: parseInteger(values.order) ?? 0,
    hostIds: values.hostIds,
    translations: Object.fromEntries(
      sent.map(([locale, translation]) => [
        locale,
        {
          name: translation.name.trim(),
          slug: translation.slug.trim(),
          description: translation.description.trim() || null,
        },
      ]),
    ),
  };
}

export function toUpdateShowBody(
  values: ShowFormValues,
  defaultLocale: string,
  version: number,
): UpdatePodcastShowBody {
  return { ...toUpsertShowBody(values, defaultLocale), version };
}

function translationErrors(values: ShowTranslationValues): Partial<Record<ShowField, string>> {
  const errors: Partial<Record<ShowField, string>> = {};
  const name = values.name.trim();
  const slug = values.slug.trim();
  if (name === "" || name.length > PODCAST_SHOW_NAME_MAX_LENGTH) errors.name = FIELD_MESSAGES.name;
  if (slug === "" || slug.length > PODCAST_SHOW_SLUG_MAX_LENGTH || !BLOG_SLUG_PATTERN.test(slug)) {
    errors.slug = FIELD_MESSAGES.slug;
  }
  if (values.description.trim().length > PODCAST_SHOW_DESCRIPTION_MAX_LENGTH) {
    errors.description = FIELD_MESSAGES.description;
  }
  return errors;
}

/** Field errors for what would be sent; empty when the body is valid. */
export function validateShowForm(values: ShowFormValues, defaultLocale: string): ShowFormErrors {
  const errors: ShowFormErrors = { translations: {} };
  for (const [locale, translation] of Object.entries(values.translations)) {
    if (!isSent(locale, translation, defaultLocale)) continue;
    const found = translationErrors(translation);
    if (Object.keys(found).length > 0) errors.translations[locale] = found;
  }
  const order = parseInteger(values.order);
  if (order === null || order > PODCAST_SHOW_ORDER_MAX_VALUE) errors.order = ORDER_MESSAGE;
  if (values.hostIds.length > PODCAST_SHOW_HOSTS_MAX_COUNT) errors.hosts = HOSTS_MESSAGE;
  return errors;
}

export function hasShowErrors(errors: ShowFormErrors): boolean {
  return (
    errors.order !== undefined ||
    errors.hosts !== undefined ||
    Object.keys(errors.translations).length > 0
  );
}
