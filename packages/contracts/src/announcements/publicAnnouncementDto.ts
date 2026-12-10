import { z } from "zod";
import { publicBlogImageDto } from "../blog";
import { publicLocaleQuery } from "../public/publicSiteSettingsDto";
import { ANNOUNCEMENT_THEMES } from "./announcementConstants";

/*
 * Public announcements contract (`/public/v1`). `id` is the id of the announcement: the web keeps
 * it in the browser to not show it again once closed. `.strict()` everywhere: it is public and
 * versioned.
 */

export const publicAnnouncementsQuery = publicLocaleQuery;

export const publicAnnouncementButtonDto = z.strictObject({
  label: z.string(),
  /** An internal route of the web (`/calendario-anual`) or an external `https` URL. */
  href: z.string(),
});
export type PublicAnnouncementButtonDto = z.infer<
  typeof publicAnnouncementButtonDto
>;

export const publicAnnouncementDto = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  /** Plain text. */
  body: z.string(),
  button: publicAnnouncementButtonDto.optional(),
  /** The webp variants of the image; absent when it has none or is not ready. */
  image: z.array(publicBlogImageDto).min(1).optional(),
  /** The look on the web; absent: `classic`. */
  theme: z.enum(ANNOUNCEMENT_THEMES).optional(),
  /** When it stops being served. */
  endsAt: z.iso.datetime({ offset: true }),
});
export type PublicAnnouncementDto = z.infer<typeof publicAnnouncementDto>;

/** Live and current now, most important first; at most `PUBLIC_ANNOUNCEMENTS_MAX_COUNT`. */
export const publicAnnouncementsDto = z.strictObject({
  announcements: z.array(publicAnnouncementDto),
});
export type PublicAnnouncementsDto = z.infer<typeof publicAnnouncementsDto>;
