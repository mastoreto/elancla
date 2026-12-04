import type { NewsletterIssueDto } from "@ancla/contracts";

/** The subject in the default language, else in the first language the issue has; null if none. */
export function issueSubject(
  issue: Pick<NewsletterIssueDto, "translations">,
  defaultLocale: string,
): string | null {
  const translation = issue.translations[defaultLocale] ?? Object.values(issue.translations)[0];
  return translation?.subject ?? null;
}
