import { z } from "zod";
import { RECORD_POST_VIEW_IP_MAX_LENGTH } from "../blog";
import { PUBLIC_LOCALE_PATTERN } from "../public";
import {
  NEWSLETTER_CONSENT_SOURCE_MAX_LENGTH,
  NEWSLETTER_CONSENT_VERSION_MAX_LENGTH,
  NEWSLETTER_EMAIL_MAX_LENGTH,
  NEWSLETTER_NAME_MAX_LENGTH,
  NEWSLETTER_TOKEN_MAX_LENGTH,
} from "./newsletterConstants";

const USER_AGENT_MAX_LENGTH = 512;

/**
 * Body the web forwards for `POST newsletter/subscribe`. `ip` and `userAgent` only mirror what the
 * web server saw (the API rate limits by the forwarded address and never stores either of them).
 * `source` is the route of the page where the form was filled in; `consentVersion` is the version
 * of the consent text the person accepted.
 */
export const subscribeNewsletterBody = z.strictObject({
  email: z.string().trim().max(NEWSLETTER_EMAIL_MAX_LENGTH).pipe(z.email()),
  name: z.string().trim().max(NEWSLETTER_NAME_MAX_LENGTH).optional(),
  locale: z.string().regex(PUBLIC_LOCALE_PATTERN),
  consentVersion: z
    .string()
    .trim()
    .min(1)
    .max(NEWSLETTER_CONSENT_VERSION_MAX_LENGTH),
  source: z.string().trim().min(1).max(NEWSLETTER_CONSENT_SOURCE_MAX_LENGTH),
  ip: z.string().trim().min(1).max(RECORD_POST_VIEW_IP_MAX_LENGTH),
  userAgent: z.string().max(USER_AGENT_MAX_LENGTH).optional(),
});
export type SubscribeNewsletterBody = z.infer<typeof subscribeNewsletterBody>;

/** Body of `confirm` and `unsubscribe`: the token that came in the email link. */
export const newsletterTokenBody = z.strictObject({
  token: z.string().min(1).max(NEWSLETTER_TOKEN_MAX_LENGTH),
});
export type NewsletterTokenBody = z.infer<typeof newsletterTokenBody>;

/** The same answer whether or not the email was already known: it never reveals that. */
export const newsletterSubscribeAcceptedDto = z.strictObject({
  accepted: z.literal(true),
});
export type NewsletterSubscribeAcceptedDto = z.infer<
  typeof newsletterSubscribeAcceptedDto
>;

/** `confirm` and `unsubscribe` answer with nothing: no email, no id, no state. */
export const newsletterEmptyDto = z.strictObject({});
export type NewsletterEmptyDto = z.infer<typeof newsletterEmptyDto>;
