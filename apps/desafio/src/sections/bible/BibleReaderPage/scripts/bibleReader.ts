import {
  type BibleVersion,
  isBibleVersion,
} from '@ancla/content/bibleBooks/bibleVersions';
import { lastChapter, rememberChapter } from 'src/scripts/bibleHistory';
import {
  fetchChapter,
  saveBibleVersion,
  storedBibleVersion,
} from 'src/scripts/bibleVersion';
import { renderBibleBlocks } from 'src/utils/renderBibleBlocks';
import {
  chapterKey,
  type ReaderContext,
  type ReaderMessages,
} from './readerContext';
import { initVerseSheet } from './verseSheet';
import { chapterHighlights } from './verseStore';
import { initVersionDialog } from './versionDialog';

function todayRange(root: HTMLElement): ReaderContext['today'] {
  const from = Number(root.dataset.todayFrom);
  if (!from) return null;
  const to = Number(root.dataset.todayTo);
  return { from, to: to || null };
}

/** `today` for the first verse of the reading, `reading` for the rest, nothing for a whole chapter. */
function todayMark(context: ReaderContext, verse: number): string | null {
  const { today } = context;
  if (!today || (today.from === 1 && today.to === null)) return null;
  if (verse < today.from || (today.to !== null && verse > today.to))
    return null;
  return verse === today.from ? 'key' : 'reading';
}

function paintMarks(context: ReaderContext): void {
  const highlights = chapterHighlights(chapterKey(context));
  for (const part of context.root.querySelectorAll<HTMLElement>(
    '[data-verse]'
  )) {
    const verse = Number(part.dataset.verse);
    const mark = todayMark(context, verse);
    if (mark) part.dataset.mark = mark;
    else delete part.dataset.mark;
    const color = highlights[verse];
    if (color) part.dataset.highlight = color;
    else delete part.dataset.highlight;
    part.dataset.selected = String(verse === context.selected);
  }
}

async function showVersion(
  context: ReaderContext,
  version: BibleVersion
): Promise<void> {
  const { root } = context;
  const chapter = await fetchChapter(version, context.book, context.chapter);
  const text = root.querySelector<HTMLElement>('[data-bible-text]');
  if (!chapter || !text) {
    root
      .querySelector('[data-bible-unavailable]')
      ?.toggleAttribute('hidden', Boolean(text?.innerHTML));
    return;
  }
  text.innerHTML = renderBibleBlocks(chapter.blocks);
  root.querySelector('[data-bible-unavailable]')?.setAttribute('hidden', '');
  const copyright = root.querySelector('[data-bible-copyright]');
  if (copyright) copyright.textContent = chapter.copyright;
  for (const label of document.querySelectorAll('[data-version-label]'))
    label.textContent = version;
  context.version = version;
  root.dataset.version = version;
  context.selected = null;
  paintMarks(context);
}

/**
 * The Bible reader: the visitor's version, today's reading marked, their highlights and the verse
 * actions. `/biblia` itself moves on to the chapter the visitor was reading.
 */
export async function initBibleReader(root: HTMLElement): Promise<void> {
  const book = root.dataset.book ?? '';
  const chapter = Number(root.dataset.chapter);
  const last = lastChapter();
  if (
    root.dataset.entry === 'true' &&
    last &&
    (last.book !== book || last.chapter !== chapter)
  ) {
    location.replace(`${root.dataset.basePath}/${last.book}/${last.chapter}`);
    return;
  }
  rememberChapter({ book, chapter });
  const rendered = root.dataset.version;
  const context: ReaderContext = {
    root,
    messages: JSON.parse(root.dataset.messages ?? '{}') as ReaderMessages,
    book,
    bookName: root.dataset.bookName ?? book,
    chapter,
    version: isBibleVersion(rendered) ? rendered : storedBibleVersion(),
    selected: null,
    today: todayRange(root),
    repaint: () => paintMarks(context),
  };
  const sheet = initVerseSheet(context);
  initVersionDialog(context, (version) => {
    saveBibleVersion(version);
    void showVersion(context, version);
  });
  root
    .querySelector('[data-bible-text]')
    ?.addEventListener('click', (event) => {
      const verse = (event.target as HTMLElement).closest<HTMLElement>(
        '[data-verse]'
      );
      if (verse) sheet.open(Number(verse.dataset.verse));
    });
  paintMarks(context);
  const wanted = storedBibleVersion();
  if (wanted !== rendered) await showVersion(context, wanted);
}
