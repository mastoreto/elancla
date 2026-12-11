import {
  type BlogRichTextDoc,
  type ChallengeDevotionalDraftSnapshot,
  DEVOTIONAL_DAY_MAX,
  DEVOTIONAL_READING_MINUTES_MAX,
} from "@ancla/contracts";
import {
  emptyPassage,
  isPassageAccepted,
  isPassageBlank,
  passageFromStored,
  toPassageInput,
} from "@/components/content/passage-row";
import { slugify } from "@/lib/slugify";
import type {
  DevotionalFormErrors,
  DevotionalFormValues,
  DevotionalTranslationValues,
} from "../../types";
import { quizError, toQuizInput, toQuizValues } from "../devotionalQuizValues";

export const EMPTY_BODY: BlogRichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

function emptyTranslation(): DevotionalTranslationValues {
  return {
    title: "",
    slug: "",
    slugEdited: false,
    excerpt: "",
    body: structuredClone(EMPTY_BODY),
    seoDescription: "",
    quiz: [],
  };
}

/** The editor's values from the stored snapshot (working, else live), every language present. */
export function toDevotionalFormValues(
  stored: Record<string, unknown> | null,
  locales: readonly string[],
): DevotionalFormValues {
  const snapshot = (stored ?? {}) as ChallengeDevotionalDraftSnapshot;
  return {
    kind: snapshot.kind ?? "article",
    linkedDevotionalId: snapshot.linkedDevotionalId ?? "",
    translations: Object.fromEntries(
      locales.map((locale) => {
        const own = snapshot.translations?.[locale];
        const base = emptyTranslation();
        return [
          locale,
          own
            ? {
                title: own.title,
                // A draft made from the "new devotional" dialog has a title only: the slug starts
                // from it and keeps following it until it is edited by hand.
                slug: own.slug || slugify(own.title ?? ""),
                slugEdited: Boolean(own.slug),
                excerpt: own.excerpt ?? "",
                body: own.body ?? base.body,
                seoDescription: own.seoDescription ?? "",
                quiz: toQuizValues(own.quiz),
              }
            : base,
        ];
      }),
    ),
    day: snapshot.day ? String(snapshot.day) : "",
    passage: snapshot.passage ? passageFromStored(snapshot.passage) : emptyPassage(),
    authorProfileId: snapshot.authorProfileId ?? "",
    readingMinutes: snapshot.readingMinutes ? String(snapshot.readingMinutes) : "",
    coverMediaId: snapshot.cover?.mediaId ?? "",
    coverName: snapshot.cover ? "Portada actual" : "",
    coverAlt: snapshot.cover?.alt ?? "",
  };
}

/** The title change, with the slug following it until it is edited by hand. */
export function withTitle(
  translation: DevotionalTranslationValues,
  title: string,
): DevotionalTranslationValues {
  return translation.slugEdited
    ? { ...translation, title }
    : { ...translation, title, slug: slugify(title) };
}

const isFilled = (translation: DevotionalTranslationValues): boolean =>
  translation.title.trim() !== "";

function isWhole(value: string, min: number, max: number): boolean {
  const number = Number(value);
  return value.trim() !== "" && Number.isInteger(number) && number >= min && number <= max;
}

/** A quiz has nothing but its questions, so the main language cannot go without them. */
function missingQuizError(
  values: DevotionalFormValues,
  locale: string,
  defaultLocale: string,
): string | undefined {
  const isMissing =
    values.kind === "quiz" &&
    locale === defaultLocale &&
    values.translations[locale]?.quiz.length === 0;
  return isMissing ? "Un cuestionario necesita sus preguntas en el idioma principal." : undefined;
}

/** The first language whose quiz is started but not complete: the API would refuse it. */
export function incompleteQuizLocale(values: DevotionalFormValues): string | undefined {
  return Object.entries(values.translations).find(([, translation]) =>
    quizError(translation.quiz),
  )?.[0];
}

/** What publishing requires; a draft only needs the default language's title. */
export function validateDevotionalForm(
  values: DevotionalFormValues,
  defaultLocale: string,
): DevotionalFormErrors {
  const errors: DevotionalFormErrors = { translations: {}, details: {} };
  for (const [locale, translation] of Object.entries(values.translations)) {
    if (locale !== defaultLocale && !isFilled(translation)) continue;
    const own: DevotionalFormErrors["translations"][string] = {};
    if (!isFilled(translation)) own.title = "El título es obligatorio.";
    if (translation.slug.trim() === "") own.slug = "Indica el slug.";
    const quiz = quizError(translation.quiz) ?? missingQuizError(values, locale, defaultLocale);
    if (quiz) own.quiz = quiz;
    if (Object.keys(own).length > 0) errors.translations[locale] = own;
  }
  if (!isWhole(values.day, 1, DEVOTIONAL_DAY_MAX)) errors.details.day = "Indica el día (1, 2, 3…).";
  if (!isPassageAccepted(values.passage)) errors.details.passage = "Indica un pasaje válido.";
  if (values.authorProfileId === "") errors.details.authorProfileId = "Elige el autor.";
  if (
    values.readingMinutes !== "" &&
    !isWhole(values.readingMinutes, 1, DEVOTIONAL_READING_MINUTES_MAX)
  ) {
    errors.details.readingMinutes = `Entre 1 y ${DEVOTIONAL_READING_MINUTES_MAX} minutos.`;
  }
  return errors;
}

export function hasDevotionalFormErrors(errors: DevotionalFormErrors): boolean {
  return Object.keys(errors.translations).length > 0 || Object.keys(errors.details).length > 0;
}

const optionalText = (value: string): string | undefined =>
  value.trim() === "" ? undefined : value.trim();

/** The draft snapshot: what is filled goes, what is empty is left out (the draft schema is partial). */
export function toDevotionalSnapshot(values: DevotionalFormValues): Record<string, unknown> {
  const translations = Object.fromEntries(
    Object.entries(values.translations)
      .filter(([, translation]) => isFilled(translation))
      .map(([locale, translation]) => [
        locale,
        {
          title: translation.title.trim(),
          ...(translation.slug.trim() ? { slug: translation.slug.trim() } : {}),
          ...(optionalText(translation.excerpt)
            ? { excerpt: optionalText(translation.excerpt) }
            : {}),
          ...(values.kind === "article" ? { body: translation.body } : {}),
          ...(optionalText(translation.seoDescription)
            ? { seoDescription: optionalText(translation.seoDescription) }
            : {}),
          ...(translation.quiz.length > 0 ? { quiz: toQuizInput(translation.quiz) } : {}),
        },
      ]),
  );
  return {
    kind: values.kind,
    ...(values.kind === "quiz" && values.linkedDevotionalId
      ? { linkedDevotionalId: values.linkedDevotionalId }
      : {}),
    translations,
    ...(values.day.trim() ? { day: Number(values.day) } : {}),
    ...(isPassageBlank(values.passage) ? {} : { passage: toPassageInput(values.passage) }),
    ...(values.authorProfileId ? { authorProfileId: values.authorProfileId } : {}),
    ...(values.kind === "article" && values.readingMinutes.trim()
      ? { readingMinutes: Number(values.readingMinutes) }
      : {}),
    ...(values.coverMediaId
      ? { cover: { mediaId: values.coverMediaId, alt: values.coverAlt.trim() } }
      : {}),
  };
}
