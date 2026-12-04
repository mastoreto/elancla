import {
  AUDIT_ACTIONS,
  type SendNewsletterIssueBody,
  type SendNewsletterIssueResponse,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { auditSourceFrom, writeAudit } from "../../../../core/audit";
import type { AuthenticatedContext } from "../../../../core/context";
import { withTransaction } from "../../../../core/db";
import { getApiEnv } from "../../../../core/env";
import { getMailer, type Mailer } from "../../../../core/mail";
import { StaleVersionError } from "../../../blog";
import {
  type BlogCorpus,
  loadBlogCorpus,
} from "../../../public/useCases/loadBlogCorpus";
import {
  claimDelivery,
  listRecipientsMissingIssue,
  markIssueSent,
  releaseDelivery,
  type SubscriberRow,
  startSendingIfVersion,
} from "../../data";
import {
  buildNewsletterLinks,
  createUnsubscribeToken,
  IssueAlreadySentError,
} from "../../domain";
import { loadNewsletterConfig } from "../loadAvailableNewsletter";
import { renderIssueEmail } from "../renderIssueEmail";
import { requireIssueRow } from "../requireIssueRow";
import { resolveIssuePosts } from "../resolveIssuePosts";
import { toIssueDto } from "../toIssueDto";

/** Resend's limit is 2 requests per second: one email every 550 ms stays under it. */
const SEND_PAUSE_MS = 550;
let sendPauseMs = SEND_PAUSE_MS;

/** Tests do not wait between emails; production code never calls this. */
export function setSendPauseForTests(milliseconds: number | undefined): void {
  sendPauseMs = milliseconds ?? SEND_PAUSE_MS;
}

const pause = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function loadCorporaFor(
  organizationId: string,
  locales: ReadonlySet<string>,
): Promise<Map<string, BlogCorpus>> {
  const now = new Date();
  const corpora = new Map<string, BlogCorpus>();
  for (const locale of locales) {
    corpora.set(
      locale,
      await loadBlogCorpus({ organizationId, requestedLocale: locale, now }),
    );
  }
  return corpora;
}

/**
 * Sends the issue, in the request, to every confirmed subscriber that does not have it yet, each in
 * their language, one by one. Every email that goes out is recorded, so sending again (after a
 * failure, or a double click) only mails who is missing. The issue becomes `SENT` only when
 * nobody is missing; a failure leaves it `SENDING` for the "Resume" button.
 * ponytail: in-request send, ~250 recipients max; move to a cron-drained queue past that.
 */
export async function sendNewsletterIssue(input: {
  ctx: AuthenticatedContext;
  id: string;
  body: SendNewsletterIssueBody;
  mailer?: Mailer;
}): Promise<SendNewsletterIssueResponse> {
  const { ctx, id, body } = input;
  const { organizationId } = ctx;
  const mailer = input.mailer ?? getMailer();
  const issue = await requireIssueRow(db, organizationId, id);
  if (issue.status === "SENT") throw new IssueAlreadySentError();
  if (issue.version !== body.version) throw new StaleVersionError();

  const config = await loadNewsletterConfig(organizationId);
  const recipients = await listRecipientsMissingIssue(organizationId, id);
  // Checked before anything goes out: a dead post blocks the whole issue, in any language it has.
  const corpora = await loadCorporaFor(
    organizationId,
    new Set(recipients.map((recipient) => recipient.locale)),
  );
  for (const corpus of corpora.values()) {
    resolveIssuePosts(
      corpus,
      issue.postIds,
      buildNewsletterLinks({
        publicSiteUrl: config.publicSiteUrl,
        locale: corpus.ctx.locale,
        defaultLocale: config.defaultLocale,
      }),
    );
  }

  const source = auditSourceFrom(ctx, organizationId);
  if (issue.status === "DRAFT") {
    await withTransaction(db, async (tx) => {
      const started = await startSendingIfVersion(
        tx,
        { id, organizationId, version: body.version },
        ctx.user.id,
      );
      if (!started) throw new StaleVersionError();
      await writeAudit(tx, source, {
        action: AUDIT_ACTIONS.newsletterIssue.sendStarted,
        entity: { type: "newsletterIssue", id },
        metadata: { recipients: recipients.length },
      });
    });
  }

  const secret = getApiEnv().NEWSLETTER_TOKEN_SECRET;
  let delivered = 0;
  let failed = 0;
  const deliverTo = async (subscriber: SubscriberRow): Promise<void> => {
    const corpus = corpora.get(subscriber.locale) as BlogCorpus;
    const email = await renderIssueEmail({
      config,
      issue,
      locale: subscriber.locale,
      corpus,
      recipient: {
        name: subscriber.name,
        unsubscribeToken: createUnsubscribeToken(secret, subscriber.id),
      },
    });
    await mailer.send({ to: subscriber.email, ...email });
  };
  for (const [index, subscriber] of recipients.entries()) {
    if (index > 0) await pause(sendPauseMs);
    // Another request already has this one (a concurrent "Resume"): it is theirs to send.
    if (!(await claimDelivery(id, subscriber.id))) continue;
    try {
      await deliverTo(subscriber);
      delivered += 1;
    } catch (error) {
      failed += 1;
      await releaseDelivery(id, subscriber.id);
      console.error(
        JSON.stringify({
          level: "error",
          job: "newsletter.send",
          issueId: id,
          subscriberId: subscriber.id,
          message: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  if (failed === 0) {
    await withTransaction(db, async (tx) => {
      await markIssueSent(tx, organizationId, id, new Date());
      await writeAudit(tx, source, {
        action: AUDIT_ACTIONS.newsletterIssue.sent,
        entity: { type: "newsletterIssue", id },
        metadata: { delivered },
      });
    });
  }
  const after = await requireIssueRow(db, organizationId, id);
  return { issue: await toIssueDto(organizationId, after), delivered, failed };
}
