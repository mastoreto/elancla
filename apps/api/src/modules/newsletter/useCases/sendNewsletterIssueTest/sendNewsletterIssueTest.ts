import { AUDIT_ACTIONS } from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { getMailer, type Mailer } from "../../../../core/mail";
import { loadBlogCorpus } from "../../../public/useCases/loadBlogCorpus";
import { assertEnabledLocale } from "../assertEnabledLocale";
import { loadNewsletterConfig } from "../loadAvailableNewsletter";
import { PREVIEW_UNSUBSCRIBE_TOKEN } from "../previewNewsletterIssue";
import { renderIssueEmail } from "../renderIssueEmail";
import { requireIssueRow } from "../requireIssueRow";

/**
 * Mails the issue to whoever is logged in, with `[Test]` in the subject. It touches no subscriber
 * and records no delivery, so it can be repeated freely and never counts as sent.
 */
export async function sendNewsletterIssueTest(input: {
  ctx: AuthenticatedContext;
  id: string;
  locale: string;
  mailer?: Mailer;
}): Promise<void> {
  const { ctx, id, locale } = input;
  const mailer = input.mailer ?? getMailer();
  const issue = await requireIssueRow(db, ctx.organizationId, id);
  const config = await loadNewsletterConfig(ctx.organizationId);
  assertEnabledLocale(config, locale);
  const corpus = await loadBlogCorpus({
    organizationId: ctx.organizationId,
    requestedLocale: locale,
    now: new Date(),
  });
  const email = await renderIssueEmail({
    config,
    issue,
    locale,
    corpus,
    recipient: {
      name: ctx.user.name,
      unsubscribeToken: PREVIEW_UNSUBSCRIBE_TOKEN,
    },
    isTest: true,
  });
  await mailer.send({ to: ctx.user.email, ...email });
  await writeAudit(db, auditSourceFrom(ctx, ctx.organizationId), {
    action: AUDIT_ACTIONS.newsletterIssue.testSent,
    entity: { type: "newsletterIssue", id },
    metadata: { locale },
  });
}
