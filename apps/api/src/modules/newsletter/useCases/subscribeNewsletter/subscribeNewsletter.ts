import { AUDIT_ACTIONS, type SubscribeNewsletterBody } from "@ancla/contracts";
import { db } from "@ancla/db";
import { renderNewsletterConfirmEmail } from "@ancla/emails";
import { writeAudit } from "../../../../core/audit";
import { withTransaction } from "../../../../core/db";
import { getMailer, type Mailer } from "../../../../core/mail";
import { isUniqueViolation } from "../../../editorial";
import {
  createSubscriberRow,
  findSubscriberByEmail,
  updateSubscriberRow,
} from "../../data";
import {
  buildNewsletterLinks,
  CONFIRM_TOKEN_TTL_DAYS,
  decideSubscribeAction,
  issueConfirmToken,
  normalizeEmail,
} from "../../domain";
import { anonymousAuditSource } from "../anonymousAuditSource";
import {
  loadAvailableNewsletter,
  type NewsletterConfig,
} from "../loadAvailableNewsletter";
import { resolveSubscriberLocale } from "../resolveSubscriberLocale";

interface PendingConfirmation {
  email: string;
  locale: string;
  token: string;
}

async function sendConfirmation(
  config: NewsletterConfig,
  pending: PendingConfirmation,
  mailer: Mailer,
): Promise<void> {
  const links = buildNewsletterLinks({
    publicSiteUrl: config.publicSiteUrl,
    locale: pending.locale,
    defaultLocale: config.defaultLocale,
  });
  const email = await renderNewsletterConfirmEmail({
    locale: pending.locale,
    churchName: config.name,
    recipientEmail: pending.email,
    confirmUrl: links.confirmUrl(pending.token),
    expiresInDays: CONFIRM_TOKEN_TTL_DAYS,
  });
  await mailer.send({ to: pending.email, ...email });
}

/**
 * Registers the request and, when it applies, mails the confirmation link. The caller answers the
 * same 202 whatever happened (new, pending, confirmed or unsubscribed), so the response never
 * reveals whether an email is on the list. Nothing is sent to a subscriber until they confirm.
 * ponytail: the mail is awaited, so a new email takes a bit longer to answer than a known one;
 * moving the send out of the request (queue) closes that timing gap if it ever matters.
 */
export async function subscribeNewsletter(input: {
  organizationId: string;
  body: SubscribeNewsletterBody;
  headers: Headers;
  now?: Date;
  mailer?: Mailer;
}): Promise<void> {
  const { organizationId, body, headers } = input;
  const now = input.now ?? new Date();
  const mailer = input.mailer ?? getMailer();
  const config = await loadAvailableNewsletter(organizationId);
  const email = normalizeEmail(body.email);
  const locale = resolveSubscriberLocale(body.locale, config);
  const name = body.name?.trim() || null;
  const source = anonymousAuditSource(headers, organizationId);

  const pending = await withTransaction(
    db,
    async (tx): Promise<PendingConfirmation | null> => {
      const existing = await findSubscriberByEmail(tx, organizationId, email);
      const action = decideSubscribeAction(
        existing?.status ?? null,
        existing?.confirmSentAt ?? null,
        now,
      );
      if (action === "none") return null;
      const issued = issueConfirmToken(now);
      const tokenColumns = {
        confirmTokenHash: issued.hash,
        confirmTokenExpiresAt: issued.expiresAt,
        confirmSentAt: now,
      };
      const consentColumns = {
        consentVersion: body.consentVersion,
        consentSource: body.source,
        consentAt: now,
      };

      if (action === "resend" && existing) {
        await updateSubscriberRow(tx, existing.id, tokenColumns);
        return { email, locale: existing.locale, token: issued.token };
      }

      const row = existing
        ? await updateSubscriberRow(tx, existing.id, {
            status: "PENDING",
            name: name ?? existing.name,
            locale,
            confirmedAt: null,
            unsubscribedAt: null,
            ...tokenColumns,
            ...consentColumns,
          })
        : await createSubscriberRow(tx, {
            organizationId,
            email,
            name,
            locale,
            status: "PENDING",
            ...tokenColumns,
            ...consentColumns,
          });
      // No email in the trail: it cannot be edited, so it could never be erased.
      await writeAudit(tx, source, {
        action: AUDIT_ACTIONS.newsletterSubscriber.subscribed,
        entity: { type: "newsletterSubscriber", id: row.id },
        after: {
          status: row.status,
          locale: row.locale,
          consentVersion: row.consentVersion,
          consentSource: row.consentSource,
        },
      });
      return { email, locale: row.locale, token: issued.token };
    },
  ).catch((error: unknown) => {
    // Two requests for the same new email at once: the loser asks for nothing more.
    if (isUniqueViolation(error)) return null;
    throw error;
  });

  if (!pending) return;
  // After the commit: a failed email must not undo the registration, and the person can ask again.
  await sendConfirmation(config, pending, mailer).catch((error: unknown) => {
    console.error(
      JSON.stringify({
        level: "error",
        job: "newsletter.confirmation",
        organizationId,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
  });
}
