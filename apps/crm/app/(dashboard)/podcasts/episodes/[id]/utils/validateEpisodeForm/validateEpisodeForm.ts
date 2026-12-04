import {
  PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH,
  PODCAST_EPISODE_GUEST_MAX_LENGTH,
  PODCAST_EPISODE_GUESTS_MAX_COUNT,
  PODCAST_EPISODE_NUMBER_MAX,
  PODCAST_EPISODE_SEASON_MAX,
  PODCAST_EPISODE_TITLE_MAX_LENGTH,
  podcastEpisodeSnapshot,
} from "@ancla/contracts";
import type {
  EpisodeFormErrors,
  EpisodeFormValues,
  EpisodeGeneralField,
  EpisodeTranslationField,
} from "../../types";
import { toEpisodeSnapshot } from "../episodeFormValues";

const TRANSLATION_MESSAGES: Record<EpisodeTranslationField, string> = {
  title: `Escribe un título de hasta ${PODCAST_EPISODE_TITLE_MAX_LENGTH} caracteres.`,
  description: `La descripción admite hasta ${PODCAST_EPISODE_DESCRIPTION_MAX_LENGTH} caracteres de texto.`,
};

const GENERAL_MESSAGES: Record<EpisodeGeneralField, string> = {
  season: `La temporada es un número entero entre 1 y ${PODCAST_EPISODE_SEASON_MAX}.`,
  number: `El número es un entero entre 1 y ${PODCAST_EPISODE_NUMBER_MAX}.`,
  publishedOn: "Indica la fecha de publicación.",
  guests: `Hasta ${PODCAST_EPISODE_GUESTS_MAX_COUNT} invitados de ${PODCAST_EPISODE_GUEST_MAX_LENGTH} caracteres como máximo.`,
  cover: "La portada propia no es válida: súbela de nuevo.",
};

/** Where each key of the snapshot reports its problems in the form. */
const GENERAL_FIELD_BY_KEY: Record<string, EpisodeGeneralField> = {
  season: "season",
  number: "number",
  publishedOn: "publishedOn",
  guests: "guests",
  coverMediaId: "cover",
};

function isTranslationField(key: unknown): key is EpisodeTranslationField {
  return typeof key === "string" && key in TRANSLATION_MESSAGES;
}

/** Field errors for what would be sent; empty when the snapshot is valid. */
export function validateEpisodeForm(
  values: EpisodeFormValues,
  defaultLocale: string,
): EpisodeFormErrors {
  const errors: EpisodeFormErrors = { translations: {}, general: {} };
  const result = podcastEpisodeSnapshot.safeParse(toEpisodeSnapshot(values, defaultLocale));
  if (result.success) return errors;
  for (const issue of result.error.issues) {
    const [root, locale, field] = issue.path;
    if (root === "translations" && typeof locale === "string" && isTranslationField(field)) {
      const current = errors.translations[locale] ?? {};
      errors.translations[locale] = {
        ...current,
        [field]: current[field] ?? TRANSLATION_MESSAGES[field],
      };
      continue;
    }
    const general = typeof root === "string" ? GENERAL_FIELD_BY_KEY[root] : undefined;
    if (general) errors.general[general] ??= GENERAL_MESSAGES[general];
  }
  return errors;
}

export function hasEpisodeFormErrors(errors: EpisodeFormErrors): boolean {
  return (
    Object.keys(errors.general).length > 0 ||
    Object.values(errors.translations).some((fields) => Object.keys(fields).length > 0)
  );
}
