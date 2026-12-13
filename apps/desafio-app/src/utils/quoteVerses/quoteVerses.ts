import type { BibleBlock } from '@ancla/content/bibleText';

/** The text of verses `from`–`to` of a chapter's blocks, joined in reading order. */
export function quoteVerses(
  blocks: readonly BibleBlock[],
  from: number,
  to: number
): string {
  let verse = 0;
  const parts: string[] = [];
  for (const block of blocks) {
    // A new paragraph or poetry line: keep the words apart ("Dios: A los santos").
    parts.push(' ');
    for (const span of block.spans) {
      if (span.verse !== undefined) {
        verse = span.verse;
        continue;
      }
      if (verse >= from && verse <= to) parts.push(span.text);
    }
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}
