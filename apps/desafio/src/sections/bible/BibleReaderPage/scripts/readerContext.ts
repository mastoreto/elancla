import type { BibleVersion } from '@ancla/content/bibleBooks/bibleVersions';

export interface ReaderMessages {
  copied: string;
  saved: string;
  save: string;
  copy: string;
  compareTitle: string;
  compareChosen: string;
  compareToday: string;
  compareFirst: string;
  unavailable: string;
}

/** What the reader's parts share: the chapter shown, its version and the verse picked. */
export interface ReaderContext {
  root: HTMLElement;
  messages: ReaderMessages;
  book: string;
  bookName: string;
  chapter: number;
  version: BibleVersion;
  selected: number | null;
  /** Today's reading in this chapter (`to: null` = to the end), if any. */
  today: { from: number; to: number | null } | null;
  /** Repaints the marks after the text or the choices change. */
  repaint: () => void;
}

export const verseReference = (context: ReaderContext, verse: number): string =>
  `${context.bookName} ${context.chapter}:${verse}`;

export const chapterKey = (context: ReaderContext): string =>
  `${context.version}/${context.book}/${context.chapter}`;

/** The plain text of a verse as the page shows it (without its number). */
export function shownVerseText(context: ReaderContext, verse: number): string {
  return [
    ...context.root.querySelectorAll<HTMLElement>(`[data-verse="${verse}"]`),
  ]
    .map((part) => {
      const copy = part.cloneNode(true) as HTMLElement;
      for (const number of copy.querySelectorAll('sup')) number.remove();
      return copy.textContent ?? '';
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}
