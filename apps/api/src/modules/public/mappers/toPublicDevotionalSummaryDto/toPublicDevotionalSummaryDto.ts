import type {
  PublicBlogImageDto,
  PublicDevotionalAuthorDto,
  PublicDevotionalSummaryDto,
  PublicLinkedDevotionalDto,
} from "@ancla/contracts";
import { readingStats } from "../../../blog";
import { initials } from "../../../people";
import type { PublicDevotionalAuthorRow } from "../../data";
import {
  type DevotionalEntry,
  devotionalKindOf,
  findLinkedDevotional,
} from "../../domain";
import { webpVariantsOf } from "../toPublicBlogImages";

/** A stand-alone quiz has no body: it reads as an empty document. */
export const EMPTY_BODY = { type: "doc", content: [] } as const;

/** What the devotional mappers read besides the devotional; everything is already loaded. */
export interface DevotionalMapperContext {
  authors: ReadonlyMap<string, PublicDevotionalAuthorRow>;
  images: ReadonlyMap<string, PublicBlogImageDto[]>;
  publicBaseUrl: string;
  /** The edition's entries, to find the article or quiz a devotional is paired with. */
  entries: readonly DevotionalEntry[];
}

export function toPublicDevotionalAuthorDto(
  authorProfileId: string,
  corpus: DevotionalMapperContext,
): PublicDevotionalAuthorDto {
  const row = corpus.authors.get(authorProfileId);
  if (!row) return { name: "", initials: "", photo: null };
  const photo = webpVariantsOf(row.photo, corpus.publicBaseUrl);
  return {
    name: row.name,
    initials: initials(row.name),
    photo: photo.length > 0 ? photo : null,
  };
}

/** The reading time the author set, else the one computed from the body; none for a quiz. */
export function devotionalReadingMinutes(
  entry: DevotionalEntry,
): number | null {
  if (devotionalKindOf(entry) === "quiz") return null;
  return (
    entry.snapshot.readingMinutes ??
    readingStats(entry.translation.body ?? EMPTY_BODY).readingMinutes
  );
}

/** The released article or quiz paired with this devotional, as the site links to it. */
export function toPublicLinkedDevotionalDto(
  entry: DevotionalEntry,
  corpus: Pick<DevotionalMapperContext, "entries">,
): PublicLinkedDevotionalDto | null {
  const linked = findLinkedDevotional(entry, corpus.entries);
  if (!linked) return null;
  return {
    kind: devotionalKindOf(linked),
    day: linked.snapshot.day,
    slug: linked.translation.slug,
    title: linked.translation.title,
  };
}

/** A devotional of the list. A scheduled one shows its day and date, without a link. */
export function toPublicDevotionalSummaryDto(
  entry: DevotionalEntry,
  corpus: DevotionalMapperContext,
): PublicDevotionalSummaryDto {
  const { snapshot, translation, visible } = entry;
  const cover = snapshot.cover
    ? (corpus.images.get(snapshot.cover.mediaId) ?? [])
    : [];
  return {
    day: snapshot.day,
    kind: devotionalKindOf(entry),
    state: visible ? "published" : "next",
    slug: visible ? translation.slug : null,
    title: translation.title,
    excerpt: translation.excerpt ?? null,
    passage: snapshot.passage,
    author: toPublicDevotionalAuthorDto(snapshot.authorProfileId, corpus),
    readingMinutes: visible ? devotionalReadingMinutes(entry) : null,
    publishAt: entry.releaseAt.toISOString(),
    locale: entry.locale,
    cover:
      snapshot.cover && cover.length > 0
        ? { alt: snapshot.cover.alt, image: cover }
        : null,
    hasQuiz: visible && (translation.quiz?.length ?? 0) > 0,
    linkedDevotional: visible
      ? toPublicLinkedDevotionalDto(entry, corpus)
      : null,
  };
}
