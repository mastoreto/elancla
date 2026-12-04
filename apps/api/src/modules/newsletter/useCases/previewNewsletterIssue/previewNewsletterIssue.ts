import type { NewsletterPreviewDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { loadBlogCorpus } from "../../../public/useCases/loadBlogCorpus";
import { assertEnabledLocale } from "../assertEnabledLocale";
import { loadNewsletterConfig } from "../loadAvailableNewsletter";
import { renderIssueEmail } from "../renderIssueEmail";
import { requireIssueRow } from "../requireIssueRow";

/** Preview-only token: it opens nothing, so the preview never carries a working unsubscribe link. */
export const PREVIEW_UNSUBSCRIBE_TOKEN = "preview";

/** What a subscriber of that language would get, rendered (the CRM shows it in a sandboxed iframe). */
export async function previewNewsletterIssue(input: {
  organizationId: string;
  id: string;
  locale: string;
}): Promise<NewsletterPreviewDto> {
  const { organizationId, id, locale } = input;
  const issue = await requireIssueRow(db, organizationId, id);
  const config = await loadNewsletterConfig(organizationId);
  assertEnabledLocale(config, locale);
  const corpus = await loadBlogCorpus({
    organizationId,
    requestedLocale: locale,
    now: new Date(),
  });
  const { subject, html } = await renderIssueEmail({
    config,
    issue,
    locale,
    corpus,
    recipient: { name: null, unsubscribeToken: PREVIEW_UNSUBSCRIBE_TOKEN },
  });
  return { subject, html };
}
