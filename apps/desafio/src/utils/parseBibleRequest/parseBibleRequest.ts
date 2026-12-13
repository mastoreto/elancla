import { type BibleVersion, isBibleVersion } from '@ancla/content';
import { BIBLE_BOOKS } from '@ancla/contracts';

export interface BibleRequest {
  version: BibleVersion;
  book: string;
  chapter: number;
}

/** The chapter a Bible request asks for, or `null` when the version, book or chapter does not exist. */
export function parseBibleRequest(params: {
  version?: string;
  book?: string;
  chapter?: string;
}): BibleRequest | null {
  const { version, book, chapter } = params;
  if (!isBibleVersion(version)) return null;
  const known = BIBLE_BOOKS.find((item) => item.code === book);
  const number = Number(chapter);
  if (
    !known ||
    !Number.isInteger(number) ||
    number < 1 ||
    number > known.chapters
  )
    return null;
  return { version, book: known.code, chapter: number };
}
