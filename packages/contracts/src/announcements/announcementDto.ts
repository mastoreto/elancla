import { z } from "zod";
import { revisionSummaryDto } from "../editorial";
import { ANNOUNCEMENT_TITLE_MAX_LENGTH } from "./announcementConstants";

/**
 * `POST /content/announcements`: the title (in the organization's default language) of an
 * announcement that starts as a draft the editor then completes.
 */
export const createAnnouncementBody = z.strictObject({
  title: z.string().trim().min(1).max(ANNOUNCEMENT_TITLE_MAX_LENGTH),
});
export type CreateAnnouncementBody = z.infer<typeof createAnnouncementBody>;

export const createAnnouncementResponse = z.strictObject({ id: z.uuid() });
export type CreateAnnouncementResponse = z.infer<
  typeof createAnnouncementResponse
>;

/**
 * Where an announcement is, for the CRM list: the workflow states with no live revision
 * (`draft`, `in_review`), `paused`, and for a published one the moment of its period.
 */
export const ANNOUNCEMENT_STATUSES = [
  "draft",
  "in_review",
  "paused",
  "scheduled",
  "active",
  "expired",
] as const;
export const announcementStatusDto = z.enum(ANNOUNCEMENT_STATUSES);
export type AnnouncementStatus = z.infer<typeof announcementStatusDto>;

/**
 * Row of the CRM announcements table. `title`, `startsAt`, `endsAt` and `priority` come from the
 * working revision (else the live one) and are null before the first draft. `status` is calculated
 * with the current time from the live revision, so it says what the public sees.
 */
export const announcementListItemDto = z.strictObject({
  id: z.uuid(),
  status: announcementStatusDto,
  /** Title in the organization's default language. */
  title: z.string().nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  endsAt: z.iso.datetime({ offset: true }).nullable(),
  priority: z.number().int().nullable(),
  live: revisionSummaryDto.nullable(),
  working: revisionSummaryDto.nullable(),
});
export type AnnouncementListItemDto = z.infer<typeof announcementListItemDto>;

export const announcementListDto = z.strictObject({
  items: z.array(announcementListItemDto),
});
export type AnnouncementListDto = z.infer<typeof announcementListDto>;
