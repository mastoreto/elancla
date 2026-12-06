import { type SermonTranslation, sermonSnapshot } from "@ancla/contracts";
import {
  isPassageBlank,
  passageFromStored,
  toPassageInput,
} from "@/components/content/passage-row";
import { slugify } from "@/lib/slugify";
import type { AttachmentValues, SermonFormValues, SermonTranslationValues } from "../../types";
import { EMPTY_RICH_TEXT, isRichTextEmpty, richTextForEditor } from "../richTextValue";

/** What the editor can say about a PDF it only knows by id. */
const STORED_ATTACHMENT_NAME = "PDF adjunto";

/** "fe, esperanza,, fe" becomes ["fe", "esperanza"]: trimmed, no blanks, no repeats. */
export function parseTags(tagsText: string): string[] {
  const tags = tagsText
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
  return [...new Set(tags)];
}

function emptyTranslation(): SermonTranslationValues {
  return {
    title: "",
    slug: "",
    slugEdited: false,
    summary: "",
    tagsText: "",
    preacherNotes: EMPTY_RICH_TEXT,
    outline: EMPTY_RICH_TEXT,
    seoTitle: "",
    seoDescription: "",
  };
}

function fromStored(stored: SermonTranslation): SermonTranslationValues {
  return {
    title: stored.title,
    slug: stored.slug,
    // A slug still equal to its title's (e.g. prefilled from the video) keeps following the title.
    slugEdited: stored.slug !== slugify(stored.title),
    summary: stored.summary ?? "",
    tagsText: stored.tags.join(", "),
    preacherNotes: richTextForEditor(stored.preacherNotes),
    outline: richTextForEditor(stored.outline),
    seoTitle: stored.seoTitle ?? "",
    seoDescription: stored.seoDescription ?? "",
  };
}

function blankForm(locales: readonly string[]): SermonFormValues {
  return {
    translations: Object.fromEntries(locales.map((locale) => [locale, emptyTranslation()])),
    preacherProfileId: "",
    seriesId: "",
    seriesOrder: "",
    preachedOn: "",
    passages: [],
    featured: false,
    coverMediaId: "",
    attachments: [],
  };
}

/** The form state for every language: what the snapshot holds, blank for the rest. */
export function toSermonFormValues(
  snapshot: Record<string, unknown> | null,
  locales: readonly string[],
): SermonFormValues {
  const parsed = snapshot ? sermonSnapshot.safeParse(snapshot) : null;
  if (!parsed?.success) return blankForm(locales);
  const stored = parsed.data;
  return {
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = stored.translations[locale];
        return [locale, translation ? fromStored(translation) : emptyTranslation()];
      }),
    ),
    preacherProfileId: stored.preacherProfileId ?? "",
    seriesId: stored.seriesId ?? "",
    seriesOrder: stored.seriesOrder === undefined ? "" : String(stored.seriesOrder),
    preachedOn: stored.preachedOn,
    passages: stored.passages.map(passageFromStored),
    featured: stored.featured,
    coverMediaId: stored.coverMediaId ?? "",
    attachments: stored.attachmentMediaIds.map(
      (mediaId): AttachmentValues => ({ mediaId, name: STORED_ATTACHMENT_NAME }),
    ),
  };
}

function isTranslationBlank(values: SermonTranslationValues): boolean {
  return (
    values.title.trim() === "" &&
    values.slug.trim() === "" &&
    values.summary.trim() === "" &&
    values.tagsText.trim() === "" &&
    values.seoTitle.trim() === "" &&
    values.seoDescription.trim() === "" &&
    isRichTextEmpty(values.preacherNotes) &&
    isRichTextEmpty(values.outline)
  );
}

function toTranslationInput(values: SermonTranslationValues): Record<string, unknown> {
  const summary = values.summary.trim();
  const seoTitle = values.seoTitle.trim();
  const seoDescription = values.seoDescription.trim();
  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    tags: parseTags(values.tagsText),
    ...(summary ? { summary } : {}),
    ...(isRichTextEmpty(values.preacherNotes) ? {} : { preacherNotes: values.preacherNotes }),
    ...(isRichTextEmpty(values.outline) ? {} : { outline: values.outline }),
    ...(seoTitle ? { seoTitle } : {}),
    ...(seoDescription ? { seoDescription } : {}),
  };
}

/** The passages that go: rows nobody typed in are dropped. */
export function keptPassages(values: SermonFormValues): SermonFormValues["passages"] {
  return values.passages.filter((passage) => !isPassageBlank(passage));
}

/**
 * The snapshot to send, with exactly the keys the API's strict schema knows. The default language
 * always goes (the API requires it); a blank translation of any other language is left out so it
 * does not fail validation. `seriesId` and `seriesOrder` always go together.
 */
export function toSermonSnapshot(
  values: SermonFormValues,
  defaultLocale: string,
): Record<string, unknown> {
  const translations = Object.entries(values.translations)
    .filter(([locale, translation]) => locale === defaultLocale || !isTranslationBlank(translation))
    .map(([locale, translation]) => [locale, toTranslationInput(translation)] as const);
  const hasSeries = values.seriesId !== "";
  return {
    translations: Object.fromEntries(translations),
    ...(values.preacherProfileId ? { preacherProfileId: values.preacherProfileId } : {}),
    ...(hasSeries ? { seriesId: values.seriesId, seriesOrder: Number(values.seriesOrder) } : {}),
    preachedOn: values.preachedOn,
    passages: keptPassages(values).map(toPassageInput),
    featured: values.featured,
    ...(values.coverMediaId ? { coverMediaId: values.coverMediaId } : {}),
    attachmentMediaIds: values.attachments.map((attachment) => attachment.mediaId),
  };
}
