import {
  BLOG_SLUG_PATTERN,
  SERMON_SERIES_DESCRIPTION_MAX_LENGTH,
  SERMON_SERIES_ORDER_MAX_VALUE,
  SERMON_SERIES_PLANNED_COUNT_MAX,
  SERMON_SERIES_TITLE_MAX_LENGTH,
  SERMON_SLUG_MAX_LENGTH,
  SERMON_TAG_MAX_LENGTH,
  SERMON_TAGS_MAX_COUNT,
  type SermonSeriesDto,
  type UpdateSermonSeriesBody,
  type UpsertSermonSeriesBody,
} from "@ancla/contracts";
import { parseTags } from "@/app/(dashboard)/sermons/[id]/utils/sermonFormValues";
import type {
  SeriesField,
  SeriesFormErrors,
  SeriesFormValues,
  SeriesTranslationValues,
} from "../../types";

const INTEGER_PATTERN = /^\d+$/;

const FIELD_MESSAGES = {
  title: `Escribe un título de hasta ${SERMON_SERIES_TITLE_MAX_LENGTH} caracteres.`,
  slug: "Usa solo minúsculas, números y guiones, sin guiones al inicio, al final ni repetidos.",
  description: `La descripción admite hasta ${SERMON_SERIES_DESCRIPTION_MAX_LENGTH} caracteres.`,
  tags: `Hasta ${SERMON_TAGS_MAX_COUNT} etiquetas de ${SERMON_TAG_MAX_LENGTH} caracteres.`,
} satisfies Record<SeriesField, string>;
const ORDER_MESSAGE = `Un número entero entre 0 y ${SERMON_SERIES_ORDER_MAX_VALUE}.`;
const PLANNED_COUNT_MESSAGE = `Déjalo vacío o escribe un número entero entre 1 y ${SERMON_SERIES_PLANNED_COUNT_MAX}.`;

function emptyTranslation(): SeriesTranslationValues {
  return { title: "", slug: "", slugEdited: false, description: "", tagsText: "" };
}

/** The order that places a new series after the existing ones. */
export function nextSeriesOrder(existingOrders: readonly number[]): number {
  return existingOrders.length === 0 ? 0 : Math.max(...existingOrders) + 1;
}

/** The form state for every language: what the series holds, blank for the rest. */
export function toSeriesFormValues(
  series: SermonSeriesDto | null,
  locales: readonly string[],
  existingOrders: readonly number[] = [],
): SeriesFormValues {
  return {
    order: String(series?.order ?? nextSeriesOrder(existingOrders)),
    plannedCount: series?.plannedCount == null ? "" : String(series.plannedCount),
    cover: series?.cover ?? null,
    translations: Object.fromEntries(
      locales.map((locale) => {
        const stored = series?.translations[locale];
        return [
          locale,
          stored
            ? {
                title: stored.title,
                slug: stored.slug,
                slugEdited: true,
                description: stored.description ?? "",
                tagsText: stored.tags.join(", "),
              }
            : emptyTranslation(),
        ];
      }),
    ),
  };
}

function isBlank(values: SeriesTranslationValues): boolean {
  return (
    values.title.trim() === "" &&
    values.slug.trim() === "" &&
    values.description.trim() === "" &&
    values.tagsText.trim() === ""
  );
}

/** The languages that still have no title (a blank language is not sent). */
export function incompleteSeriesLocales(
  values: SeriesFormValues,
  locales: readonly string[],
): string[] {
  return locales.filter((locale) => (values.translations[locale]?.title ?? "").trim() === "");
}

function isSent(locale: string, values: SeriesTranslationValues, defaultLocale: string): boolean {
  return locale === defaultLocale || !isBlank(values);
}

function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  return INTEGER_PATTERN.test(trimmed) ? Number(trimmed) : null;
}

/** The body to send; the numbers are only valid once `validateSeriesForm` passed. */
export function toUpsertSeriesBody(
  values: SeriesFormValues,
  defaultLocale: string,
): UpsertSermonSeriesBody {
  const sent = Object.entries(values.translations).filter(([locale, translation]) =>
    isSent(locale, translation, defaultLocale),
  );
  return {
    coverMediaId: values.cover?.id ?? null,
    plannedCount: parseInteger(values.plannedCount),
    order: parseInteger(values.order) ?? 0,
    translations: Object.fromEntries(
      sent.map(([locale, translation]) => [
        locale,
        {
          title: translation.title.trim(),
          slug: translation.slug.trim(),
          description: translation.description.trim() || null,
          tags: parseTags(translation.tagsText),
        },
      ]),
    ),
  };
}

export function toUpdateSeriesBody(
  values: SeriesFormValues,
  defaultLocale: string,
  version: number,
): UpdateSermonSeriesBody {
  return { ...toUpsertSeriesBody(values, defaultLocale), version };
}

function translationErrors(values: SeriesTranslationValues): Partial<Record<SeriesField, string>> {
  const errors: Partial<Record<SeriesField, string>> = {};
  const title = values.title.trim();
  const slug = values.slug.trim();
  const tags = parseTags(values.tagsText);
  if (title === "" || title.length > SERMON_SERIES_TITLE_MAX_LENGTH) {
    errors.title = FIELD_MESSAGES.title;
  }
  if (slug === "" || slug.length > SERMON_SLUG_MAX_LENGTH || !BLOG_SLUG_PATTERN.test(slug)) {
    errors.slug = FIELD_MESSAGES.slug;
  }
  if (values.description.trim().length > SERMON_SERIES_DESCRIPTION_MAX_LENGTH) {
    errors.description = FIELD_MESSAGES.description;
  }
  if (
    tags.length > SERMON_TAGS_MAX_COUNT ||
    tags.some((tag) => tag.length > SERMON_TAG_MAX_LENGTH)
  ) {
    errors.tags = FIELD_MESSAGES.tags;
  }
  return errors;
}

function plannedCountError(text: string): string | undefined {
  if (text.trim() === "") return undefined;
  const planned = parseInteger(text);
  const valid = planned !== null && planned >= 1 && planned <= SERMON_SERIES_PLANNED_COUNT_MAX;
  return valid ? undefined : PLANNED_COUNT_MESSAGE;
}

/** Field errors for what would be sent; empty when the body is valid. */
export function validateSeriesForm(
  values: SeriesFormValues,
  defaultLocale: string,
): SeriesFormErrors {
  const errors: SeriesFormErrors = { translations: {} };
  for (const [locale, translation] of Object.entries(values.translations)) {
    if (!isSent(locale, translation, defaultLocale)) continue;
    const found = translationErrors(translation);
    if (Object.keys(found).length > 0) errors.translations[locale] = found;
  }
  const order = parseInteger(values.order);
  if (order === null || order > SERMON_SERIES_ORDER_MAX_VALUE) errors.order = ORDER_MESSAGE;
  const plannedError = plannedCountError(values.plannedCount);
  if (plannedError) errors.plannedCount = plannedError;
  return errors;
}

export function hasSeriesErrors(errors: SeriesFormErrors): boolean {
  return (
    errors.order !== undefined ||
    errors.plannedCount !== undefined ||
    Object.keys(errors.translations).length > 0
  );
}
