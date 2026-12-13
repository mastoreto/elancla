import type { BibleBlock } from '@ancla/content/bibleText';
import { cn } from '@ancla/utils';
import {
  type PassageInput,
  passageVersesIn,
  versesInRange,
} from 'src/utils/bibleVerses';
import { renderBibleBlocks } from 'src/utils/renderBibleBlocks';

export interface PassageChapterText {
  chapter: number;
  blocks: readonly BibleBlock[];
}

const passageHtmlStyles = {
  chapter: cn('mt-4 mb-1 text-sm font-extrabold first:mt-0'),
} satisfies Record<string, unknown>;

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The verses of a passage as HTML, the same on the server and in the browser (when the visitor
 * reads another version). A passage across chapters names each one before its verses.
 */
export function passageHtml(
  passage: PassageInput,
  chapters: readonly PassageChapterText[],
  chapterLabel: (chapter: number) => string
): string {
  const named = chapters.length > 1;
  return chapters
    .map(({ chapter, blocks }) => {
      const range = passageVersesIn(passage, chapter);
      if (!range) return '';
      const label = named
        ? `<p class="${passageHtmlStyles.chapter}">${escapeHtml(chapterLabel(chapter))}</p>`
        : '';
      return label + renderBibleBlocks(versesInRange(blocks, range));
    })
    .join('');
}
