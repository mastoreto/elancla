import { normalizeSearch } from '@ancla/contracts/challenges/challengeSearch';
import {
  lastChapter,
  recentChapters,
  type StoredChapter,
} from 'src/scripts/bibleHistory';
import { fillTemplate } from 'src/utils/fillTemplate';
import {
  type CitationBook,
  parseBibleCitation,
} from '../utils/parseBibleCitation';

interface BooksMessages {
  goTo: string;
}

/** The book picker: search (names and citations), recent chapters and the testament tabs. */
export function initBibleBooks(root: HTMLElement): void {
  const books = JSON.parse(root.dataset.books ?? '[]') as CitationBook[];
  const messages = JSON.parse(root.dataset.messages ?? '{}') as BooksMessages;
  const locale = root.dataset.locale ?? 'es';
  const basePath = root.dataset.basePath ?? '/biblia';
  const search = root.querySelector<HTMLInputElement>('[data-bible-search]');
  const citation = root.querySelector<HTMLAnchorElement>('[data-citation]');
  const tabs = [
    ...root.querySelectorAll<HTMLButtonElement>('[data-testament-tab]'),
  ];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-testament]')];
  const nameOf = (code: string) =>
    books.find((book) => book.code === code)?.name ?? code;
  const hrefOf = ({ book, chapter }: StoredChapter) =>
    `${basePath}/${book}/${chapter}`;
  let testament =
    tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')?.dataset
      .testamentTab ?? 'new';

  function showCitation(query: string): void {
    const found = parseBibleCitation(query, books, locale);
    if (!citation) return;
    citation.hidden = !found;
    if (!found) return;
    const reference = `${nameOf(found.book)} ${found.chapter}${found.verse ? `:${found.verse}` : ''}`;
    citation.href = hrefOf(found);
    const label = citation.querySelector('[data-citation-label]');
    if (label) label.textContent = fillTemplate(messages.goTo, { reference });
  }

  function showBooks(): void {
    const query = search?.value ?? '';
    const needle = normalizeSearch(query);
    let shown = 0;
    for (const panel of panels) {
      panel.hidden = needle === '' && panel.dataset.testament !== testament;
      for (const book of panel.querySelectorAll<HTMLElement>(
        '[data-book-item]'
      )) {
        book.hidden = !normalizeSearch(book.dataset.search ?? '').includes(
          needle
        );
        if (!panel.hidden && !book.hidden) shown++;
      }
      for (const group of panel.querySelectorAll<HTMLElement>(
        '[data-book-group]'
      ))
        group.hidden = !group.querySelector('[data-book-item]:not([hidden])');
    }
    showCitation(query);
    root
      .querySelector('[data-testament-tabs]')
      ?.toggleAttribute('hidden', needle !== '');
    root
      .querySelector('[data-bible-empty]')
      ?.toggleAttribute(
        'hidden',
        shown > 0 || Boolean(citation && !citation.hidden)
      );
  }

  function showRecent(): void {
    const container = root.querySelector<HTMLElement>('[data-recent]');
    const template =
      root.querySelector<HTMLTemplateElement>('[data-recent-chip]');
    const chips = recentChapters().flatMap((item) => {
      const chip = template?.content.firstElementChild?.cloneNode(true);
      if (!(chip instanceof HTMLAnchorElement)) return [];
      chip.href = hrefOf(item);
      const label = chip.querySelector('[data-chip-label]');
      if (label) label.textContent = `${nameOf(item.book)} ${item.chapter}`;
      return [chip];
    });
    if (!container) return;
    container.replaceChildren(...chips);
    container.hidden = chips.length === 0;
  }

  /** Without a chapter in the address, the book the visitor was reading opens. */
  function openLastBook(): void {
    const last = lastChapter();
    if (root.dataset.hasCurrent === 'true' || !last) return;
    const details = root.querySelector<HTMLDetailsElement>(
      `[data-book="${last.book}"]`
    );
    if (!details) return;
    details.open = true;
    const link = details.querySelector<HTMLElement>(
      `[data-chapter="${last.chapter}"]`
    );
    link?.setAttribute('aria-current', 'page');
    if (link) link.dataset.marked = 'false';
    const panel = details.closest<HTMLElement>('[data-testament]');
    const tab = tabs.find(
      (item) => item.dataset.testamentTab === panel?.dataset.testament
    );
    if (tab) selectTab(tab);
  }

  function selectTab(tab: HTMLButtonElement): void {
    testament = tab.dataset.testamentTab ?? 'new';
    for (const other of tabs)
      other.setAttribute('aria-selected', String(other === tab));
    showBooks();
  }

  for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab));
  search?.addEventListener('input', showBooks);
  search?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && citation && !citation.hidden)
      location.assign(citation.href);
  });
  showRecent();
  openLastBook();
  root.querySelector('[open]')?.scrollIntoView({ block: 'center' });
  if (root.dataset.focusSearch === 'true') search?.focus();
}
