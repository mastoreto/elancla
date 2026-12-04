import type { RichTextBlock } from "@ancla/contracts";
import { newsletterCopyFor } from "../../i18n/newsletter";
import {
  NewsletterIssueEmail,
  type NewsletterIssuePost,
} from "../../templates/newsletter-issue-email";
import { type RenderedEmail, renderBoth } from "../renderBoth";

export interface NewsletterIssueInput {
  /** Language of the subscriber (`es`, `en`, `pt`); another one gets Spanish. */
  locale: string;
  churchName: string;
  subject: string;
  recipientName: string | null;
  body: readonly RichTextBlock[];
  posts: readonly NewsletterIssuePost[];
  unsubscribeUrl: string;
  /** A test send: the subject starts with the language's "[Test]" mark. */
  isTest?: boolean;
}

export function renderNewsletterIssueEmail(
  input: NewsletterIssueInput,
): Promise<RenderedEmail> {
  const copy = newsletterCopyFor(input.locale);
  const subject = input.isTest
    ? `${copy.issue.testPrefix} ${input.subject}`
    : input.subject;
  return renderBoth(
    subject,
    <NewsletterIssueEmail
      body={input.body}
      churchName={input.churchName}
      copy={copy.issue}
      lang={copy.htmlLang}
      posts={input.posts}
      recipientName={input.recipientName}
      subject={subject}
      unsubscribeUrl={input.unsubscribeUrl}
    />,
  );
}
