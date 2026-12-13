import type { BibleBlock } from '@ancla/content/bibleText';

/** A verse range inside one chapter; `to: null` runs to the end of the chapter. */
export interface VerseRange {
  from: number;
  to: number | null;
}

export interface PassageInput {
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

/** Every chapter a passage touches, in order. */
export function passageChapters(passage: PassageInput): number[] {
  const last = passage.chapterTo ?? passage.chapter;
  return Array.from(
    { length: Math.max(1, last - passage.chapter + 1) },
    (_, index) => passage.chapter + index
  );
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

const inRange = (verse: number | null, range: VerseRange): boolean =>
  verse !== null &&
  verse >= range.from &&
  (range.to === null || verse <= range.to);

/**
 * The blocks of a chapter cut to the verses of `range`: the paragraphs and poetry lines that hold
 * them, each with only those verses' spans. Section titles are left out.
 */
export function versesInRange(
  blocks: readonly BibleBlock[],
  range: VerseRange
): BibleBlock[] {
  let current: number | null = null;
  const result: BibleBlock[] = [];
  for (const block of blocks) {
    const spans = block.spans.filter((span) => {
      if (span.verse !== undefined) current = span.verse;
      return block.kind !== 'title' && inRange(current, range);
    });
    if (spans.length > 0) result.push({ ...block, spans });
  }
  return result;
}

// Quotation marks the version opens or closes a speech with, which a quote of one verse cuts.
const EDGE_QUOTES = /^[«»"“”'‘’\s]+|[«»"“”'‘’\s]+$/g;

/** A verse ready to quote on its own: without the dangling quotation marks at its edges. */
export function trimQuotes(text: string): string {
  return text.replace(EDGE_QUOTES, '');
}
