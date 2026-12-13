import {
  type BibleChapterDto,
  type BibleVersion,
  fetchBibleChapter,
} from '@ancla/content';

/** The YouVersion App Key of the server (never sent to the browser). */
export function youVersionAppKey(): string | null {
  return (
    process.env.YOUVERSION_APP_KEY ||
    process.env.PUBLIC_YOUVERSION_APP_KEY ||
    null
  );
}

/**
 * A chapter for a server-rendered page, or `null` when there is no key, it does not exist or
 * YouVersion fails: the page then simply renders without the text.
 */
export async function loadBibleChapter(
  version: BibleVersion,
  book: string,
  chapter: number
): Promise<BibleChapterDto | null> {
  const appKey = youVersionAppKey();
  if (!appKey) return null;
  return fetchBibleChapter({ appKey, version, book, chapter }).catch(
    () => null
  );
}
