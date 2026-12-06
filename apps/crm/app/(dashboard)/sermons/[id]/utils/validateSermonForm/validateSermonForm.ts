import {
  BLOG_SLUG_PATTERN,
  SERMON_ATTACHMENTS_MAX_COUNT,
  SERMON_PASSAGES_MAX_COUNT,
  SERMON_SEO_DESCRIPTION_MAX_LENGTH,
  SERMON_SEO_TITLE_MAX_LENGTH,
  SERMON_SLUG_MAX_LENGTH,
  SERMON_SUMMARY_MAX_LENGTH,
  SERMON_TAG_MAX_LENGTH,
  SERMON_TAGS_MAX_COUNT,
  SERMON_TITLE_MAX_LENGTH,
  sermonSnapshot,
} from "@ancla/contracts";
import { validatePassage } from "@/components/content/passage-row";
import type {
  SermonFormErrors,
  SermonFormValues,
  SermonGeneralField,
  SermonTranslationField,
} from "../../types";
import { keptPassages, toSermonSnapshot } from "../sermonFormValues";

const TRANSLATION_MESSAGES: Record<SermonTranslationField, string> = {
  title: `Escribe un título de hasta ${SERMON_TITLE_MAX_LENGTH} caracteres.`,
  slug: "El slug no es válido.",
  summary: `Escribe un resumen de hasta ${SERMON_SUMMARY_MAX_LENGTH} caracteres.`,
  tags: `Hasta ${SERMON_TAGS_MAX_COUNT} etiquetas de ${SERMON_TAG_MAX_LENGTH} caracteres como máximo.`,
  preacherNotes: "Los comentarios del predicador no son válidos: revisa los enlaces y el largo.",
  outline: "El bosquejo no es válido: revisa los enlaces y el largo.",
  seoTitle: `El título SEO admite hasta ${SERMON_SEO_TITLE_MAX_LENGTH} caracteres.`,
  seoDescription: `La descripción SEO admite hasta ${SERMON_SEO_DESCRIPTION_MAX_LENGTH} caracteres.`,
};

const GENERAL_MESSAGES: Record<SermonGeneralField, string> = {
  preacherProfileId: "Elige un predicador de la lista.",
  seriesOrder: "Indica la posición dentro de la serie (un número desde 1).",
  preachedOn: "Indica la fecha en que se predicó.",
  passages: `Hasta ${SERMON_PASSAGES_MAX_COUNT} pasajes.`,
  cover: "La portada propia no es válida: súbela de nuevo.",
  attachments: `Hasta ${SERMON_ATTACHMENTS_MAX_COUNT} PDF, sin repetir.`,
};

/** Where each key of the snapshot reports its problems in the form. */
const GENERAL_FIELD_BY_KEY: Record<string, SermonGeneralField> = {
  preacherProfileId: "preacherProfileId",
  seriesId: "seriesOrder",
  seriesOrder: "seriesOrder",
  preachedOn: "preachedOn",
  passages: "passages",
  coverMediaId: "cover",
  attachmentMediaIds: "attachments",
};

function isTranslationField(key: unknown): key is SermonTranslationField {
  return typeof key === "string" && key in TRANSLATION_MESSAGES;
}

/** Why a slug cannot be used, in Spanish; `null` when it is fine. */
export function describeSlugProblem(slug: string): string | null {
  if (slug === "") return "Escribe el slug del sermón.";
  if (slug.length > SERMON_SLUG_MAX_LENGTH) {
    return `El slug admite hasta ${SERMON_SLUG_MAX_LENGTH} caracteres.`;
  }
  if (!BLOG_SLUG_PATTERN.test(slug)) {
    return "Usa solo minúsculas, números y guiones, sin guiones al inicio, al final ni repetidos.";
  }
  return null;
}

/** Field errors for what would be sent; empty when the snapshot is valid. */
export function validateSermonForm(
  values: SermonFormValues,
  defaultLocale: string,
): SermonFormErrors {
  const snapshot = toSermonSnapshot(values, defaultLocale);
  const errors: SermonFormErrors = { translations: {}, general: {}, passages: {} };
  const addTranslationError = (locale: string, field: SermonTranslationField) => {
    const current = errors.translations[locale] ?? {};
    errors.translations[locale] = {
      ...current,
      [field]: current[field] ?? TRANSLATION_MESSAGES[field],
    };
  };

  for (const [locale, translation] of Object.entries(
    snapshot.translations as Record<string, { slug: string }>,
  )) {
    const slugProblem = describeSlugProblem(translation.slug);
    if (slugProblem) {
      errors.translations[locale] = { ...errors.translations[locale], slug: slugProblem };
    }
  }

  for (const passage of keptPassages(values)) {
    const passageErrors = validatePassage(passage);
    if (Object.keys(passageErrors).length > 0) errors.passages[passage.key] = passageErrors;
  }

  const result = sermonSnapshot.safeParse(snapshot);
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const [root, locale, field] = issue.path;
    if (root === "translations" && typeof locale === "string" && isTranslationField(field)) {
      if (field !== "slug") addTranslationError(locale, field);
      continue;
    }
    // Passage rows have their own, more precise messages; only the count is general.
    const general = typeof root === "string" ? GENERAL_FIELD_BY_KEY[root] : undefined;
    const isPassageRow = root === "passages" && issue.path.length > 1;
    if (general && !isPassageRow) errors.general[general] ??= GENERAL_MESSAGES[general];
  }
  return errors;
}

export function hasSermonFormErrors(errors: SermonFormErrors): boolean {
  return (
    Object.keys(errors.general).length > 0 ||
    Object.keys(errors.passages).length > 0 ||
    Object.values(errors.translations).some((fields) => Object.keys(fields).length > 0)
  );
}
