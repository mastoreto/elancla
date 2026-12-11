import type {
  PublicBlogImageDto,
  PublicDevotionalAuthorDto,
  PublicDevotionalSummaryDto,
} from "@ancla/contracts";
import { readingStats } from "../../../blog";
import { initials } from "../../../people";
import type { PublicDevotionalAuthorRow } from "../../data";
import type { DevotionalEntry } from "../../domain";
import { webpVariantsOf } from "../toPublicBlogImages";

/** A stand-alone quiz has no body: it reads as an empty document. */
export const EMPTY_BODY = { type: "doc", content: [] } as const;

/** What the devotional mappers read besides the devotional; everything is already loaded. */
export interface DevotionalMapperContext {
  authors: ReadonlyMap<string, PublicDevotionalAuthorRow>;
  images: ReadonlyMap<string, PublicBlogImageDto[]>;
  publicBaseUrl: string;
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

/** The reading time the author set, else the one computed from the body. */
export function devotionalReadingMinutes(entry: DevotionalEntry): number {
  return (
    entry.snapshot.readingMinutes ??
    readingStats(entry.translation.body ?? EMPTY_BODY).readingMinutes
  );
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
  };
}
