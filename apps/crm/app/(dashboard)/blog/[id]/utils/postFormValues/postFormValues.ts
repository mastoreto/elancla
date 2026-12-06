import {
  type BlogPostDraftSnapshot,
  type BlogRichTextDoc,
  blogPostDraftSnapshot,
} from "@ancla/contracts";
import { fromDateTimeLocal, toDateTimeLocal, todayInputValue } from "@/lib/dateTimeLocal";
import type { PostCoverValues, PostFormValues, PostTranslationValues } from "../../types";

export const EMPTY_BODY: BlogRichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

const DEFAULT_COVER: PostCoverValues = {
  kind: "design",
  mediaId: "",
  alt: "",
  previewUrl: null,
  glyph: "anchor",
  tint: "paper",
};

/** A body with no block, or only empty paragraphs, counts as not written. */
export function isBodyEmpty(body: BlogRichTextDoc): boolean {
  return body.content.every((block) => block.type === "paragraph" && !block.content?.length);
}

/** "fe, esperanza,, fe" becomes ["fe", "esperanza"]: trimmed, no blanks, no repeats. */
export function parseTags(tagsText: string): string[] {
  const tags = tagsText
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
  return [...new Set(tags)];
}

function emptyTranslation(): PostTranslationValues {
  return {
    title: "",
    slug: "",
    slugEdited: false,
    excerpt: "",
    body: EMPTY_BODY,
    tagsText: "",
    seoTitle: "",
    seoDescription: "",
  };
}

function fromStored(stored: BlogPostDraftSnapshot["translations"][string]): PostTranslationValues {
  return {
    title: stored.title,
    slug: stored.slug ?? "",
    slugEdited: Boolean(stored.slug),
    excerpt: stored.excerpt ?? "",
    body: stored.body?.content.length ? stored.body : EMPTY_BODY,
    tagsText: stored.tags.join(", "),
    seoTitle: stored.seoTitle ?? "",
    seoDescription: stored.seoDescription ?? "",
  };
}

function blankForm(locales: readonly string[], today: string): PostFormValues {
  return {
    translations: Object.fromEntries(locales.map((locale) => [locale, emptyTranslation()])),
    authorProfileId: "",
    categoryId: "",
    seriesId: "",
    seriesOrder: "",
    featured: false,
    relatedPostIds: [],
    cover: DEFAULT_COVER,
    writtenAt: today,
    publishAt: "",
  };
}

function toCoverValues(cover: BlogPostDraftSnapshot["cover"]): PostCoverValues {
  if (!cover) return DEFAULT_COVER;
  return cover.kind === "photo"
    ? { ...DEFAULT_COVER, kind: "photo", mediaId: cover.mediaId, alt: cover.alt }
    : { ...DEFAULT_COVER, kind: "design", glyph: cover.glyph, tint: cover.tint };
}

/** The form state for every language: what the snapshot holds, blank for the rest. */
export function toPostFormValues(
  snapshot: Record<string, unknown> | null,
  locales: readonly string[],
  today: string = todayInputValue(),
): PostFormValues {
  const blank = blankForm(locales, today);
  const parsed = snapshot ? blogPostDraftSnapshot.safeParse(snapshot) : null;
  if (!parsed?.success) return blank;
  const stored = parsed.data;
  const { cover } = stored;
  return {
    translations: Object.fromEntries(
      locales.map((locale) => {
        const translation = stored.translations[locale];
        return [locale, translation ? fromStored(translation) : emptyTranslation()];
      }),
    ),
    authorProfileId: stored.authorProfileId ?? "",
    categoryId: stored.categoryId ?? "",
    seriesId: stored.seriesId ?? "",
    seriesOrder: stored.seriesOrder === undefined ? "" : String(stored.seriesOrder),
    featured: stored.featured,
    relatedPostIds: stored.relatedPostIds,
    cover: toCoverValues(cover),
    writtenAt: stored.writtenAt ?? today,
    publishAt: toDateTimeLocal(stored.publishAt),
  };
}

function isTranslationBlank(values: PostTranslationValues): boolean {
  return (
    values.title.trim() === "" &&
    values.slug.trim() === "" &&
    values.excerpt.trim() === "" &&
    values.tagsText.trim() === "" &&
    values.seoTitle.trim() === "" &&
    values.seoDescription.trim() === "" &&
    isBodyEmpty(values.body)
  );
}

function toTranslationInput(values: PostTranslationValues): Record<string, unknown> {
  const seoTitle = values.seoTitle.trim();
  const seoDescription = values.seoDescription.trim();
  const slug = values.slug.trim();
  const excerpt = values.excerpt.trim();
  return {
    title: values.title.trim(),
    ...(slug ? { slug } : {}),
    ...(excerpt ? { excerpt } : {}),
    body: values.body,
    tags: parseTags(values.tagsText),
    ...(seoTitle ? { seoTitle } : {}),
    ...(seoDescription ? { seoDescription } : {}),
  };
}

function toCoverInput(cover: PostCoverValues): Record<string, unknown> {
  return cover.kind === "photo"
    ? { kind: "photo", mediaId: cover.mediaId, alt: cover.alt.trim() }
    : { kind: "design", glyph: cover.glyph, tint: cover.tint };
}

/** The key only when there is something to send: a draft may leave it for later. */
const optional = (key: string, value: string): Record<string, string> =>
  value ? { [key]: value } : {};

/**
 * The snapshot to send, with exactly the keys the API's strict schema knows. The default language
 * always goes (the API requires it); a blank translation of any other language is left out so it
 * does not fail validation.
 */
export function toPostSnapshot(
  values: PostFormValues,
  defaultLocale: string,
): Record<string, unknown> {
  const translations = Object.entries(values.translations)
    .filter(([locale, translation]) => locale === defaultLocale || !isTranslationBlank(translation))
    .map(([locale, translation]) => [locale, toTranslationInput(translation)] as const);
  const publishAt = fromDateTimeLocal(values.publishAt);
  const hasCover = values.cover.kind === "design" || values.cover.mediaId !== "";
  return {
    translations: Object.fromEntries(translations),
    ...optional("authorProfileId", values.authorProfileId),
    ...optional("categoryId", values.categoryId),
    ...optional("seriesId", values.seriesId),
    ...(values.seriesId && values.seriesOrder ? { seriesOrder: Number(values.seriesOrder) } : {}),
    featured: values.featured,
    relatedPostIds: values.relatedPostIds,
    ...(hasCover ? { cover: toCoverInput(values.cover) } : {}),
    ...optional("writtenAt", values.writtenAt),
    ...(publishAt ? { publishAt } : {}),
  };
}
