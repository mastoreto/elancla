import { fetchChapter, storedBibleVersion } from 'src/scripts/bibleVersion';
import { trimQuotes, verseText } from 'src/utils/bibleVerses';

/** Shows the verse in the visitor's version when it is not the one the page was rendered in. */
export async function initVerseCard(root: HTMLElement): Promise<void> {
  const version = storedBibleVersion();
  if (version === root.dataset.version) return;
  const chapter = await fetchChapter(
    version,
    root.dataset.book ?? '',
    Number(root.dataset.chapter)
  );
  const text = chapter
    ? trimQuotes(verseText(chapter.blocks, Number(root.dataset.verse)))
    : '';
  const quote = root.querySelector<HTMLElement>('[data-verse-text]');
  if (!text || !quote) return;
  quote.textContent = `“${text}”`;
  const label = root.querySelector<HTMLElement>('[data-verse-version]');
  if (label) label.textContent = version;
  root.dataset.version = version;
}
