/*
 * Where the visitor is in the Bible (the tab opens there) and the chapters they opened last (the
 * picker's recent chips). Kept in this browser only.
 */

export interface StoredChapter {
  book: string;
  chapter: number;
}

const LAST_KEY = 'challenge:bible-last';
const RECENT_KEY = 'challenge:bible-recent';
const RECENT_LIMIT = 3;

function isChapter(value: unknown): value is StoredChapter {
  if (typeof value !== 'object' || value === null) return false;
  const { book, chapter } = value as Record<string, unknown>;
  return typeof book === 'string' && Number.isInteger(chapter);
}

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function lastChapter(): StoredChapter | null {
  const value = read(LAST_KEY);
  return isChapter(value) ? value : null;
}

export function recentChapters(): StoredChapter[] {
  const value = read(RECENT_KEY);
  return Array.isArray(value) ? value.filter(isChapter) : [];
}

/** Notes a chapter as the current one and the most recent. */
export function rememberChapter(current: StoredChapter): void {
  localStorage.setItem(LAST_KEY, JSON.stringify(current));
  const others = recentChapters().filter(
    (item) => item.book !== current.book || item.chapter !== current.chapter
  );
  localStorage.setItem(
    RECENT_KEY,
    JSON.stringify([current, ...others].slice(0, RECENT_LIMIT))
  );
}
