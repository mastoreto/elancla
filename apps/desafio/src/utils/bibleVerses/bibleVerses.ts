import type { BibleBlock } from '@ancla/content/bibleText';

/** A verse range inside one chapter; `to: null` runs to the end of the chapter. */
export interface VerseRange {
  from: number;
  to: number | null;
}

interface PassageInput {
  chapter: number;
  verseFrom?: number | null;
  chapterTo?: number | null;
  verseTo?: number | null;
}

/**
 * The plain text of `verse` in a chapter: the spans after its number until the next one, even
 * across paragraphs and poetry lines. Empty when the chapter does not have it.
 */
export function verseText(
  blocks: readonly BibleBlock[],
  verse: number
): string {
  let current: number | null = null;
  const parts: string[] = [];
  for (const block of blocks) {
    for (const span of block.spans) {
      if (span.verse !== undefined) {
        current = span.verse;
        continue;
      }
      if (current === verse) parts.push(span.text);
    }
    if (current === verse) parts.push(' ');
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}

/** The verses of a passage that fall in `chapter`, or `null` when the passage is elsewhere. */
export function passageVersesIn(
  passage: PassageInput,
  chapter: number
): VerseRange | null {
  const lastChapter = passage.chapterTo ?? passage.chapter;
  if (chapter < passage.chapter || chapter > lastChapter) return null;
  const from = chapter === passage.chapter ? (passage.verseFrom ?? 1) : 1;
  const to = chapter === lastChapter ? (passage.verseTo ?? null) : null;
  // "Mateo 11:28" without an end is that verse alone; "Mateo 11" is the whole chapter.
  const single = passage.verseFrom && !passage.verseTo && !passage.chapterTo;
  return { from, to: single ? from : to };
}

// Quotation marks the version opens or closes a speech with, which a quote of one verse cuts.
const EDGE_QUOTES = /^[«»"“”'‘’\s]+|[«»"“”'‘’\s]+$/g;

/** A verse ready to quote on its own: without the dangling quotation marks at its edges. */
export function trimQuotes(text: string): string {
  return text.replace(EDGE_QUOTES, '');
}
