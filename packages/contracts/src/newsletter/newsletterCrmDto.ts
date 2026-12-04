import { z } from "zod";
import { pageQuerySchema, richTextDocSchema } from "../common";
import { PUBLIC_LOCALE_PATTERN } from "../public";
import {
  NEWSLETTER_ISSUE_POSTS_MAX_COUNT,
  NEWSLETTER_ISSUE_STATUSES,
  NEWSLETTER_SUBJECT_MAX_LENGTH,
  NEWSLETTER_SUBSCRIBER_STATUSES,
} from "./newsletterConstants";

const SEARCH_MAX_LENGTH = 254;

export const newsletterSubscriberStatus = z.enum(
  NEWSLETTER_SUBSCRIBER_STATUSES,
);
export const newsletterIssueStatus = z.enum(NEWSLETTER_ISSUE_STATUSES);

/** A subscriber as the CRM lists them. The consent record travels with it (Ley 18.331). */
export const newsletterSubscriberDto = z.strictObject({
  id: z.uuid(),
  email: z.string(),
  name: z.string().nullable(),
  locale: z.string(),
  status: newsletterSubscriberStatus,
  consentVersion: z.string(),
  consentSource: z.string(),
  consentAt: z.iso.datetime(),
  confirmedAt: z.iso.datetime().nullable(),
  unsubscribedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export type NewsletterSubscriberDto = z.infer<typeof newsletterSubscriberDto>;

export const newsletterSubscriberCountsDto = z.strictObject({
  PENDING: z.number().int().min(0),
  CONFIRMED: z.number().int().min(0),
  UNSUBSCRIBED: z.number().int().min(0),
});
export type NewsletterSubscriberCountsDto = z.infer<
  typeof newsletterSubscriberCountsDto
>;

export const newsletterSubscribersQuery = pageQuerySchema.extend({
  status: newsletterSubscriberStatus.optional(),
  search: z.string().trim().min(1).max(SEARCH_MAX_LENGTH).optional(),
});
export type NewsletterSubscribersQuery = z.infer<
  typeof newsletterSubscribersQuery
>;

/** One page of subscribers plus the totals per state (of the whole list, not of the page). */
export const newsletterSubscriberListDto = z.strictObject({
  items: z.array(newsletterSubscriberDto),
  nextCursor: z.uuid().nullable(),
  counts: newsletterSubscriberCountsDto,
});
export type NewsletterSubscriberListDto = z.infer<
  typeof newsletterSubscriberListDto
>;

const newsletterIssueTranslationDto = z.strictObject({
  subject: z.string().trim().min(1).max(NEWSLETTER_SUBJECT_MAX_LENGTH),
  body: richTextDocSchema,
});
export type NewsletterIssueTranslationDto = z.infer<
  typeof newsletterIssueTranslationDto
>;

/**
 * An issue as the CRM edits it. `delivered` is how many subscribers already got it and `pending`
 * how many confirmed ones are still missing (all of them while it is a draft).
 */
export const newsletterIssueDto = z.strictObject({
  id: z.uuid(),
  version: z.number().int(),
  status: newsletterIssueStatus,
  postIds: z.array(z.uuid()),
  translations: z.record(z.string(), newsletterIssueTranslationDto),
  recipients: z.strictObject({
    delivered: z.number().int().min(0),
    pending: z.number().int().min(0),
  }),
  createdAt: z.iso.datetime(),
  sentAt: z.iso.datetime().nullable(),
});
export type NewsletterIssueDto = z.infer<typeof newsletterIssueDto>;

export const newsletterIssueListDto = z.strictObject({
  items: z.array(newsletterIssueDto),
});
export type NewsletterIssueListDto = z.infer<typeof newsletterIssueListDto>;

/** Create body. `translations` needs at least one language; the API checks they are enabled. */
export const upsertNewsletterIssueBody = z.strictObject({
  postIds: z
    .array(z.uuid())
    .max(NEWSLETTER_ISSUE_POSTS_MAX_COUNT)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "A post can only be listed once",
    })
    .default([]),
  translations: z
    .record(z.string(), newsletterIssueTranslationDto)
    .refine((translations) => Object.keys(translations).length > 0, {
      message: "At least one language is required",
    }),
});
export type UpsertNewsletterIssueBody = z.infer<
  typeof upsertNewsletterIssueBody
>;

/** PATCH body: the same fields plus the `version` read, for the optimistic lock (409 `stale_version`). */
export const updateNewsletterIssueBody = upsertNewsletterIssueBody.extend({
  version: z.number().int().min(1),
});
export type UpdateNewsletterIssueBody = z.infer<
  typeof updateNewsletterIssueBody
>;

export const newsletterPreviewQuery = z.strictObject({
  locale: z.string().regex(PUBLIC_LOCALE_PATTERN),
});
export type NewsletterPreviewQuery = z.infer<typeof newsletterPreviewQuery>;

/** What the CRM shows in the preview iframe (`srcDoc`). */
export const newsletterPreviewDto = z.strictObject({
  subject: z.string(),
  html: z.string(),
});
export type NewsletterPreviewDto = z.infer<typeof newsletterPreviewDto>;

/** Test send: goes to the email of the session, in this language, and records no delivery. */
export const sendNewsletterTestBody = z.strictObject({
  locale: z.string().regex(PUBLIC_LOCALE_PATTERN),
});
export type SendNewsletterTestBody = z.infer<typeof sendNewsletterTestBody>;

/** Send body: the `version` the editor read (409 `stale_version` if it moved). */
export const sendNewsletterIssueBody = z.strictObject({
  version: z.number().int().min(1),
});
export type SendNewsletterIssueBody = z.infer<typeof sendNewsletterIssueBody>;

/**
 * Result of a send. `failed` > 0 leaves the issue in `SENDING`: sending it again mails only the
 * subscribers that are still missing.
 */
export const sendNewsletterIssueResponse = z.strictObject({
  issue: newsletterIssueDto,
  delivered: z.number().int().min(0),
  failed: z.number().int().min(0),
});
export type SendNewsletterIssueResponse = z.infer<
  typeof sendNewsletterIssueResponse
>;
