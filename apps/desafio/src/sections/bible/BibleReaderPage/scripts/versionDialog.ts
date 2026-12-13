import {
  BIBLE_VERSIONS,
  type BibleVersion,
  isBibleVersion,
} from '@ancla/content/bibleBooks/bibleVersions';
import { fetchChapter } from 'src/scripts/bibleVersion';
import { trimQuotes, verseText } from 'src/utils/bibleVerses';
import { fillTemplate } from 'src/utils/fillTemplate';
import { type ReaderContext, verseReference } from './readerContext';

/** The verse the comparison shows: the one picked, today's first one or the chapter's first. */
function compareVerse(context: ReaderContext): { verse: number; note: string } {
  const { messages } = context;
  if (context.selected !== null)
    return { verse: context.selected, note: messages.compareChosen };
  if (context.today)
    return { verse: context.today.from, note: messages.compareToday };
  return { verse: 1, note: messages.compareFirst };
}

/** The version sheet: switching the version and comparing a verse in every one. */
export function initVersionDialog(
  context: ReaderContext,
  useVersion: (version: BibleVersion) => void
): void {
  const dialog = document.querySelector<HTMLDialogElement>(
    '[data-version-dialog]'
  );
  if (!dialog) return;
  const set = (selector: string, text: string) => {
    const element = dialog.querySelector<HTMLElement>(selector);
    if (element) element.textContent = text;
  };

  function compare(): void {
    const { verse, note } = compareVerse(context);
    set(
      '[data-compare-title]',
      fillTemplate(context.messages.compareTitle, {
        reference: verseReference(context, verse),
      })
    );
    set('[data-compare-note]', note);
    for (const version of BIBLE_VERSIONS) {
      const row = `[data-compare-version="${version}"]`;
      set(row, '…');
      void fetchChapter(version, context.book, context.chapter).then(
        (chapter) =>
          set(
            row,
            chapter ? trimQuotes(verseText(chapter.blocks, verse)) || '—' : '—'
          )
      );
    }
  }

  document
    .querySelector('[data-version-open]')
    ?.addEventListener('click', () => {
      for (const radio of dialog.querySelectorAll<HTMLInputElement>(
        'input[name="version"]'
      ))
        radio.checked = radio.value === context.version;
      compare();
      dialog.showModal();
    });
  dialog.addEventListener('change', (event) => {
    const value = (event.target as HTMLInputElement).value;
    if (!isBibleVersion(value)) return;
    useVersion(value);
    dialog.close();
  });
  // A tap on the backdrop closes the sheet.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}
