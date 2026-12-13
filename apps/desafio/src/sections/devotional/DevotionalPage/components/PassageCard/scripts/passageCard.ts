import { fetchChapter, storedBibleVersion } from 'src/scripts/bibleVersion';
import { passageChapters } from 'src/utils/bibleVerses';
import { announcePassageReading } from '../../../scripts/passageReading';
import { type PassageChapterText, passageHtml } from '../utils/passageHtml';

const TICK_MS = 1000;

type Passage = Parameters<typeof passageChapters>[0];

/**
 * D-66: the passage counts as read once its end was on screen and the least time went by (only
 * while the tab is visible). Without a text to read, nothing holds "mark as read" back.
 */
function trackReading(end: Element, minSeconds: number): void {
  let reachedEnd = false;
  let elapsedSeconds = 0;
  announcePassageReading('reading');
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) reachedEnd = true;
    check();
  });
  const timer = setInterval(() => {
    if (document.visibilityState === 'visible') elapsedSeconds += 1;
    check();
  }, TICK_MS);
  function check(): void {
    // `isPassageRead` of @ancla/contracts, inlined: its module loads zod, too heavy for this page.
    if (!(reachedEnd && elapsedSeconds >= minSeconds)) return;
    observer.disconnect();
    clearInterval(timer);
    announcePassageReading('done');
  }
  observer.observe(end);
}

/** The passage in the visitor's version when it is not the one the page was rendered in. */
async function showStoredVersion(
  root: HTMLElement,
  text: HTMLElement
): Promise<void> {
  const version = storedBibleVersion();
  if (version === root.dataset.version) return;
  const passage = JSON.parse(root.dataset.passage ?? '{}') as Passage;
  const book = root.dataset.book ?? '';
  const loaded = await Promise.all(
    passageChapters(passage).map((chapter) =>
      fetchChapter(version, book, chapter)
    )
  );
  if (loaded.some((chapter) => chapter === null)) return;
  const chapters = loaded.map(
    (chapter, index): PassageChapterText => ({
      chapter: passage.chapter + index,
      blocks: chapter?.blocks ?? [],
    })
  );
  const bookName = root.dataset.bookName ?? '';
  text.innerHTML = passageHtml(
    passage,
    chapters,
    (chapter) => `${bookName} ${chapter}`
  );
  const label = root.querySelector<HTMLElement>('[data-passage-version]');
  if (label) label.textContent = version;
  root.dataset.version = version;
}

export function initPassageCard(root: HTMLElement): void {
  const text = root.querySelector<HTMLElement>('[data-passage-text]');
  const end = root.querySelector('[data-passage-end]');
  if (!text || !end) {
    announcePassageReading('unavailable');
    return;
  }
  trackReading(end, Number(root.dataset.minSeconds));
  void showStoredVersion(root, text);
}
