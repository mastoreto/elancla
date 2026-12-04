export interface IssueTranslation<Body> {
  locale: string;
  subject: string;
  body: Body;
}

/**
 * The text of an issue for a reader: their language, or the default one when the issue was not
 * written in it (D-26). `null` when neither exists.
 */
export function pickIssueTranslation<Body>(
  translations: readonly IssueTranslation<Body>[],
  locale: string,
  defaultLocale: string,
): IssueTranslation<Body> | null {
  return (
    translations.find((translation) => translation.locale === locale) ??
    translations.find((translation) => translation.locale === defaultLocale) ??
    null
  );
}
