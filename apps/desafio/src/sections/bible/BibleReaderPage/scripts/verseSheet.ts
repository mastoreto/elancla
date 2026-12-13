import { trimQuotes } from 'src/utils/bibleVerses';
import {
  chapterKey,
  type ReaderContext,
  shownVerseText,
  verseReference,
} from './readerContext';
import {
  chapterHighlights,
  isBookmarked,
  isHighlightColor,
  setHighlight,
  toggleBookmark,
} from './verseStore';

const FEEDBACK_MS = 1600;

/** The actions on a tapped verse: highlight, copy, share and save. */
export function initVerseSheet(context: ReaderContext): {
  open: (verse: number) => void;
} {
  const sheet = document.querySelector<HTMLElement>('[data-verse-sheet]');
  const colors = [
    ...document.querySelectorAll<HTMLButtonElement>('[data-highlight-color]'),
  ];
  const action = (name: string) =>
    document.querySelector<HTMLButtonElement>(`[data-verse-action="${name}"]`);
  const verseKey = () => `${chapterKey(context)}/${context.selected}`;
  const quote = () => {
    const verse = context.selected ?? 0;
    return `“${trimQuotes(shownVerseText(context, verse))}” ${verseReference(context, verse)} (${context.version})`;
  };

  function flash(button: HTMLButtonElement | null, text: string): void {
    const label = button?.querySelector<HTMLElement>('[data-action-label]');
    if (!label) return;
    const idle = label.textContent;
    label.textContent = text;
    setTimeout(() => {
      label.textContent = idle;
    }, FEEDBACK_MS);
  }

  function paint(): void {
    const verse = context.selected;
    if (!sheet || verse === null) return;
    const reference = sheet.querySelector('[data-sheet-reference]');
    if (reference) reference.textContent = verseReference(context, verse);
    const current = chapterHighlights(chapterKey(context))[verse] ?? 'none';
    for (const color of colors)
      color.setAttribute(
        'aria-checked',
        String(color.dataset.highlightColor === current)
      );
    const save = action('save');
    const saved = isBookmarked(verseKey());
    save?.setAttribute('aria-pressed', String(saved));
    const label = save?.querySelector('[data-action-label]');
    if (label)
      label.textContent = saved
        ? context.messages.saved
        : context.messages.save;
  }

  function close(): void {
    if (sheet) sheet.hidden = true;
    context.selected = null;
    context.repaint();
  }

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(quote()).catch(() => undefined);
    flash(action('copy'), context.messages.copied);
  }

  async function share(): Promise<void> {
    if (!navigator.share) return copy();
    await navigator
      .share({ text: quote(), url: location.href })
      .catch(() => undefined);
  }

  for (const color of colors) {
    color.addEventListener('click', () => {
      if (context.selected === null) return;
      const value = color.dataset.highlightColor;
      setHighlight(
        chapterKey(context),
        context.selected,
        isHighlightColor(value) ? value : null
      );
      paint();
      context.repaint();
    });
  }
  action('copy')?.addEventListener('click', () => void copy());
  action('share')?.addEventListener('click', () => void share());
  action('save')?.addEventListener('click', () => {
    toggleBookmark(verseKey());
    paint();
  });
  sheet?.querySelector('[data-sheet-close]')?.addEventListener('click', close);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheet && !sheet.hidden) close();
  });

  return {
    open(verse) {
      context.selected = verse;
      if (sheet) sheet.hidden = false;
      paint();
      context.repaint();
    },
  };
}
