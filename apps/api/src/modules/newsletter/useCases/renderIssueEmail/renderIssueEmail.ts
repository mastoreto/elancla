import { richTextDocSchema } from "@ancla/contracts";
import { type RenderedEmail, renderNewsletterIssueEmail } from "@ancla/emails";
import { ValidationError } from "../../../../core/errors";
import type { BlogCorpus } from "../../../public/useCases/loadBlogCorpus";
import type { IssueRow } from "../../data";
import {
  buildNewsletterLinks,
  buildUnsubscribeHeaders,
  pickIssueTranslation,
} from "../../domain";
import type { NewsletterConfig } from "../loadAvailableNewsletter";
import { resolveIssuePosts } from "../resolveIssuePosts";

export interface IssueEmail extends RenderedEmail {
  headers: Record<string, string>;
}

/**
 * One issue, written for one reader: their language (or the default one when the issue was not
 * written in it), the posts in their language, a greeting by name when they gave one and their
 * own unsubscribe link, also as the `List-Unsubscribe` headers.
 */
export async function renderIssueEmail(input: {
  config: NewsletterConfig;
  issue: IssueRow;
  locale: string;
  corpus: BlogCorpus;
  recipient: { name: string | null; unsubscribeToken: string };
  isTest?: boolean;
}): Promise<IssueEmail> {
  const { config, issue, locale, corpus, recipient, isTest } = input;
  const text = pickIssueTranslation(
    issue.translations,
    locale,
    config.defaultLocale,
  );
  if (!text) {
    throw new ValidationError("The issue has no text to send", [
      { path: "translations", message: "No translation for this language" },
    ]);
  }
  const links = buildNewsletterLinks({
    publicSiteUrl: config.publicSiteUrl,
    locale,
    defaultLocale: config.defaultLocale,
  });
  const unsubscribePageUrl = links.unsubscribePageUrl(
    recipient.unsubscribeToken,
  );
  const email = await renderNewsletterIssueEmail({
    locale,
    churchName: config.name,
    subject: text.subject,
    recipientName: recipient.name,
    body: richTextDocSchema.parse(text.body).content,
    posts: resolveIssuePosts(corpus, issue.postIds, links),
    unsubscribeUrl: unsubscribePageUrl,
    isTest,
  });
  return {
    ...email,
    headers: buildUnsubscribeHeaders(
      links.unsubscribeEndpointUrl(recipient.unsubscribeToken),
    ),
  };
}
