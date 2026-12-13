import {
  type BibleVersion,
  DEFAULT_BIBLE_VERSION,
  isBibleVersion,
} from '@ancla/content/bibleBooks/bibleVersions';
import type { BibleChapterDto } from '@ancla/content/bibleText';

/** One choice for the whole site: the reader, the devotional verse and the comparison. */
export const BIBLE_VERSION_KEY = 'challenge:bible-version';

export function storedBibleVersion(): BibleVersion {
  const saved = localStorage.getItem(BIBLE_VERSION_KEY);
  return isBibleVersion(saved) ? saved : DEFAULT_BIBLE_VERSION;
}

export function saveBibleVersion(version: BibleVersion): void {
  localStorage.setItem(BIBLE_VERSION_KEY, version);
}

const chapters = new Map<string, Promise<BibleChapterDto | null>>();

/** A chapter from the site's BFF (kept for the page's life); `null` when it cannot be read. */
export function fetchChapter(
  version: BibleVersion,
  book: string,
  chapter: number
): Promise<BibleChapterDto | null> {
  const key = `${version}/${book}/${chapter}`;
  let request = chapters.get(key);
  if (!request) {
    request = fetch(`/api/bible/${key}`)
      .then((response) =>
        response.ok ? (response.json() as Promise<BibleChapterDto>) : null
      )
      .catch(() => null);
    chapters.set(key, request);
  }
  return request;
}
