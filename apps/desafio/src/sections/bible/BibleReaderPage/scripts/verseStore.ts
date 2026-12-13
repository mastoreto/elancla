/*
 * The visitor's highlights and saved verses, kept in this browser only. A highlight belongs to a
 * verse of one version (`NBLA/Matt/11` → {28: 'sun'}); a saved verse is its full address.
 */

export const HIGHLIGHT_COLORS = ['sun', 'sky', 'ember'] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

const HIGHLIGHTS_KEY = 'challenge:bible-highlights';
const BOOKMARKS_KEY = 'challenge:bible-bookmarks';

type HighlightMap = Record<string, Record<string, HighlightColor>>;

export const isHighlightColor = (value: unknown): value is HighlightColor =>
  HIGHLIGHT_COLORS.includes(value as HighlightColor);

function read<T>(key: string, fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

/** The highlights of a chapter in a version, by verse number. */
export function chapterHighlights(
  chapterKey: string
): Record<string, HighlightColor> {
  return read<HighlightMap>(HIGHLIGHTS_KEY, {})[chapterKey] ?? {};
}

export function setHighlight(
  chapterKey: string,
  verse: number,
  color: HighlightColor | null
): void {
  const all = read<HighlightMap>(HIGHLIGHTS_KEY, {});
  const chapter = { ...all[chapterKey] };
  if (color) chapter[verse] = color;
  else delete chapter[verse];
  all[chapterKey] = chapter;
  localStorage.setItem(HIGHLIGHTS_KEY, JSON.stringify(all));
}

export function isBookmarked(verseKey: string): boolean {
  return read<string[]>(BOOKMARKS_KEY, []).includes(verseKey);
}

/** Saves the verse, or forgets it when it was saved; answers whether it is saved now. */
export function toggleBookmark(verseKey: string): boolean {
  const saved = read<string[]>(BOOKMARKS_KEY, []);
  const next = saved.includes(verseKey)
    ? saved.filter((key) => key !== verseKey)
    : [...saved, verseKey];
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  return next.includes(verseKey);
}
