import {
  NEWSLETTER_ISSUE_POSTS_MAX_COUNT,
  NEWSLETTER_SUBJECT_MAX_LENGTH,
  type NewsletterIssueDto,
  type RichTextDoc,
  type UpdateNewsletterIssueBody,
  type UpsertNewsletterIssueBody,
} from "@ancla/contracts";
import type { IssueFormErrors, IssueFormValues, IssueTranslationValues } from "../../types";

export const EMPTY_ISSUE_BODY: RichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

const FIELD_MESSAGES = {
  subject: `Escribe un asunto de hasta ${NEWSLETTER_SUBJECT_MAX_LENGTH} caracteres.`,
  body: "Escribe el contenido del envío.",
  pair: "Completa el asunto y el contenido, o déjalos ambos vacíos.",
};
const POSTS_MESSAGE = `Hasta ${NEWSLETTER_ISSUE_POSTS_MAX_COUNT} artículos.`;

/** True when the document has no text: only empty paragraphs. */
export function isIssueBodyEmpty(body: RichTextDoc): boolean {
  return body.content.every((block) => block.type === "paragraph" && !block.content?.length);
}

function emptyTranslation(): IssueTranslationValues {
  return { subject: "", body: EMPTY_ISSUE_BODY };
}

/** The form state for every language: what the issue holds, blank for the rest. */
export function toIssueFormValues(
  issue: NewsletterIssueDto | null,
  locales: readonly string[],
): IssueFormValues {
  return {
    postIds: issue?.postIds ?? [],
    translations: Object.fromEntries(
      locales.map((locale) => {
        const stored = issue?.translations[locale];
        return [
          locale,
          stored
            ? {
                subject: stored.subject,
                body: stored.body.content.length > 0 ? stored.body : EMPTY_ISSUE_BODY,
              }
            : emptyTranslation(),
        ];
      }),
    ),
  };
}

function hasSubject(values: IssueTranslationValues): boolean {
  return values.subject.trim() !== "";
}

function hasBody(values: IssueTranslationValues): boolean {
  return !isIssueBodyEmpty(values.body);
}

/** A language is sent when it is the default one or has both its subject and its body. */
function isSent(locale: string, values: IssueTranslationValues, defaultLocale: string): boolean {
  return locale === defaultLocale || (hasSubject(values) && hasBody(values));
}

/** Half-filled languages (one of the two fields) and a default language that lacks either. */
export function incompleteIssueLocales(
  values: IssueFormValues,
  locales: readonly string[],
  defaultLocale: string,
): string[] {
  return locales.filter((locale) => {
    const translation = values.translations[locale];
    if (!translation) return locale === defaultLocale;
    const filled = Number(hasSubject(translation)) + Number(hasBody(translation));
    return locale === defaultLocale ? filled < 2 : filled === 1;
  });
}

export function toUpsertIssueBody(
  values: IssueFormValues,
  defaultLocale: string,
): UpsertNewsletterIssueBody {
  const sent = Object.entries(values.translations).filter(([locale, translation]) =>
    isSent(locale, translation, defaultLocale),
  );
  return {
    postIds: values.postIds,
    translations: Object.fromEntries(
      sent.map(([locale, translation]) => [
        locale,
        { subject: translation.subject.trim(), body: translation.body },
      ]),
    ),
  };
}

export function toUpdateIssueBody(
  values: IssueFormValues,
  defaultLocale: string,
  version: number,
): UpdateNewsletterIssueBody {
  return { ...toUpsertIssueBody(values, defaultLocale), version };
}

function translationErrors(
  locale: string,
  values: IssueTranslationValues,
  defaultLocale: string,
): IssueFormErrors["translations"][string] {
  const errors: IssueFormErrors["translations"][string] = {};
  const subject = values.subject.trim();
  if (subject.length > NEWSLETTER_SUBJECT_MAX_LENGTH) errors.subject = FIELD_MESSAGES.subject;
  if (locale === defaultLocale) {
    if (subject === "") errors.subject = FIELD_MESSAGES.subject;
    if (!hasBody(values)) errors.body = FIELD_MESSAGES.body;
    return errors;
  }
  // An optional language is all or nothing.
  if (hasSubject(values) !== hasBody(values)) {
    if (!hasSubject(values)) errors.subject = FIELD_MESSAGES.pair;
    if (!hasBody(values)) errors.body = FIELD_MESSAGES.pair;
  }
  return errors;
}

/** Field errors for what would be sent; empty when the body is valid. */
export function validateIssueForm(values: IssueFormValues, defaultLocale: string): IssueFormErrors {
  const errors: IssueFormErrors = { translations: {} };
  const locales = new Set([defaultLocale, ...Object.keys(values.translations)]);
  for (const locale of locales) {
    const translation = values.translations[locale] ?? emptyTranslation();
    const found = translationErrors(locale, translation, defaultLocale);
    if (Object.keys(found).length > 0) errors.translations[locale] = found;
  }
  if (values.postIds.length > NEWSLETTER_ISSUE_POSTS_MAX_COUNT) errors.posts = POSTS_MESSAGE;
  return errors;
}

export function hasIssueErrors(errors: IssueFormErrors): boolean {
  return errors.posts !== undefined || Object.keys(errors.translations).length > 0;
}

/** Whether the form differs from the values it started with (the saved issue). */
export function hasUnsavedIssueChanges(
  initial: IssueFormValues,
  current: IssueFormValues,
): boolean {
  return JSON.stringify(initial) !== JSON.stringify(current);
}
