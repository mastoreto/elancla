import type { RichTextDoc } from "@ancla/contracts";

export interface SiteLocales {
  locales: readonly string[];
  defaultLocale: string;
}

/** One language of an issue while it is being edited. */
export interface IssueTranslationValues {
  subject: string;
  body: RichTextDoc;
}

export interface IssueFormValues {
  /** Live blog posts to highlight, in the order they go in the email. */
  postIds: string[];
  translations: Record<string, IssueTranslationValues>;
}

export type IssueField = "subject" | "body";

export interface IssueFormErrors {
  posts?: string;
  translations: Record<string, Partial<Record<IssueField, string>>>;
}

/** A live blog post the issue can highlight. */
export interface LivePostOption {
  id: string;
  title: string;
}

/** A highlighted post as the list shows it: `unavailable` when it is no longer live. */
export interface SelectedPost extends LivePostOption {
  unavailable: boolean;
}

export type PostMoveDirection = "up" | "down";

export type ActionState = "hidden" | "disabled" | "enabled";

/** What the editor offers for an issue, given its status, the unsaved changes and the permissions. */
export interface IssueActionPlan {
  /** The fields and the order list accept changes. */
  editable: boolean;
  save: ActionState;
  preview: ActionState;
  test: ActionState;
  send: ActionState;
  resume: ActionState;
  remove: ActionState;
  /** Why the review and send buttons are disabled, when it is the unsaved draft. */
  hint: string | null;
  /** Why the form is read-only, when it is. */
  notice: string | null;
}

export interface IssuePermissions {
  create: boolean;
  edit: boolean;
  publish: boolean;
  delete: boolean;
}
