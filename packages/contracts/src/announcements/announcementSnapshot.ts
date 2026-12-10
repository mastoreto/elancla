import { z } from "zod";
import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH,
  ANNOUNCEMENT_LINK_URL_MAX_LENGTH,
  ANNOUNCEMENT_PRIORITY_DEFAULT,
  ANNOUNCEMENT_PRIORITY_MAX,
  ANNOUNCEMENT_PRIORITY_MIN,
  ANNOUNCEMENT_THEMES,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
} from "./announcementConstants";

const LOCALE_PATTERN = /^[a-z]{2}(-[A-Z]{2})?$/;
/** A route of the own site (`/calendario-anual`): no host, no query, no `//`. */
const INTERNAL_PATH_PATTERN = /^\/[\w\-/]*$/;
const HTTPS_URL_PATTERN = /^https:\/\/\S+$/;

const isInternalPath = (value: string): boolean =>
  INTERNAL_PATH_PATTERN.test(value) && !value.includes("//");

/** What the button may open: an internal route of the web or an external `https` URL. */
export const announcementLinkUrl = z
  .string()
  .max(ANNOUNCEMENT_LINK_URL_MAX_LENGTH)
  .refine((value) => isInternalPath(value) || HTTPS_URL_PATTERN.test(value), {
    message: "Must be an internal route (/path) or an https URL",
  });

/** One language of an announcement. Strict: unknown keys are a client bug, not something to store. */
export const announcementTranslation = z.strictObject({
  title: z.string().trim().min(1).max(ANNOUNCEMENT_TITLE_MAX_LENGTH),
  body: z.string().trim().max(ANNOUNCEMENT_BODY_MAX_LENGTH),
  buttonLabel: z
    .string()
    .trim()
    .min(1)
    .max(ANNOUNCEMENT_BUTTON_LABEL_MAX_LENGTH)
    .optional(),
});
export type AnnouncementTranslation = z.infer<typeof announcementTranslation>;

const instant = z.iso.datetime({ offset: true });

const endsAfterStarts = ({
  startsAt,
  endsAt,
}: {
  startsAt: string;
  endsAt: string;
}): boolean => Date.parse(endsAt) > Date.parse(startsAt);

/** The button exists when there is a link and every language has its label. */
const linkMatchesButtonLabels = ({
  linkUrl,
  translations,
}: {
  linkUrl?: string | undefined;
  translations: Record<string, AnnouncementTranslation>;
}): boolean =>
  (linkUrl !== undefined) ===
  Object.values(translations).every(({ buttonLabel }) => buttonLabel);

/**
 * What a revision of an announcement holds: its whole content (the row only holds identity).
 * Dates carry an offset and are stored in UTC; the CRM edits them in the organization's time zone.
 * That the default language is present and that the image belongs to the organization is checked
 * by the API (a schema cannot know it).
 */
export const announcementSnapshot = z
  .strictObject({
    startsAt: instant,
    endsAt: instant,
    /** Higher goes first. */
    priority: z
      .number()
      .int()
      .min(ANNOUNCEMENT_PRIORITY_MIN)
      .max(ANNOUNCEMENT_PRIORITY_MAX)
      .default(ANNOUNCEMENT_PRIORITY_DEFAULT),
    /** Absent: `classic`. */
    theme: z.enum(ANNOUNCEMENT_THEMES).optional(),
    /** A `contentImage`. */
    imageMediaId: z.uuid().optional(),
    linkUrl: announcementLinkUrl.optional(),
    translations: z
      .record(z.string().regex(LOCALE_PATTERN), announcementTranslation)
      .refine((translations) => Object.keys(translations).length > 0, {
        message: "At least one language is required",
      }),
  })
  .refine(endsAfterStarts, {
    path: ["endsAt"],
    message: "The announcement must end after it starts",
  })
  .refine(linkMatchesButtonLabels, {
    path: ["linkUrl"],
    message:
      "A link needs a button label in every language, and the other way round",
  });
export type AnnouncementSnapshot = z.infer<typeof announcementSnapshot>;
