/**
 * Version of the consent text the web shows next to the checkbox. When that text changes, bump this
 * value: each subscriber keeps the version they accepted.
 */
export const NEWSLETTER_CONSENT_VERSION = "2026-12";

/** Slug of the simple page with the privacy policy; the newsletter cannot be enabled without it live. */
export const PRIVACY_PAGE_SLUG = "privacidad";

export const NEWSLETTER_EMAIL_MAX_LENGTH = 254;
export const NEWSLETTER_NAME_MAX_LENGTH = 80;
export const NEWSLETTER_CONSENT_SOURCE_MAX_LENGTH = 120;
export const NEWSLETTER_CONSENT_VERSION_MAX_LENGTH = 40;
export const NEWSLETTER_TOKEN_MAX_LENGTH = 256;
export const NEWSLETTER_SUBJECT_MAX_LENGTH = 140;
export const NEWSLETTER_ISSUE_POSTS_MAX_COUNT = 6;

export const NEWSLETTER_SUBSCRIBER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "UNSUBSCRIBED",
] as const;
export type NewsletterSubscriberStatus =
  (typeof NEWSLETTER_SUBSCRIBER_STATUSES)[number];

export const NEWSLETTER_ISSUE_STATUSES = ["DRAFT", "SENDING", "SENT"] as const;
export type NewsletterIssueStatus = (typeof NEWSLETTER_ISSUE_STATUSES)[number];
