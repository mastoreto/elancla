import type { AnnouncementTheme } from "@ancla/contracts";

/** What one language of an announcement looks like while it is being edited. */
export interface AnnouncementTranslationValues {
  title: string;
  /** Plain text, not rich text. */
  body: string;
  /** Empty means no button label in this language. */
  buttonLabel: string;
}

export interface AnnouncementFormValues {
  /** Editing state by locale. */
  translations: Record<string, AnnouncementTranslationValues>;
  /** `YYYY-MM-DDTHH:mm` on the wall clock of the organization's zone (a `datetime-local` value). */
  startsAt: string;
  endsAt: string;
  /** Kept as typed; empty means the default priority. */
  priority: string;
  /** An internal route (`/visitanos`) or an `https` URL; empty means no button. */
  linkUrl: string;
  /** Own image (a content image); empty means the announcement has none. */
  imageMediaId: string;
  /** The look on the web: the classic card or the design of an event. */
  theme: AnnouncementTheme;
}

export type AnnouncementTranslationField = "title" | "body" | "buttonLabel";

export type AnnouncementGeneralField = "startsAt" | "endsAt" | "priority" | "linkUrl" | "image";

export interface AnnouncementFormErrors {
  translations: Record<string, Partial<Record<AnnouncementTranslationField, string>>>;
  general: Partial<Record<AnnouncementGeneralField, string>>;
}
