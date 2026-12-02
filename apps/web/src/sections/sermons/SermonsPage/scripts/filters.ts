const DEFAULT_PAGE_SIZE = 9;
const SERIES_PARAM = 'serie';

const normalize = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

interface FilterState {
  series: string;
  preacher: string;
  book: string;
  query: string;
  limit: number;
}

/**
 * Series chips, preacher and book selects and the search box, all over the cards already on the
 * page (the index is rendered whole). The series choice is mirrored in `?serie=`.
 */
export function initSermonFilters(signal: AbortSignal): void {
  const list = document.querySelector<HTMLElement>('[data-sermons-list]');
  if (!list) return;
  const cards = Array.from(
    list.querySelectorAll<HTMLElement>('[data-sermon-card]')
  );
  if (cards.length === 0) return;

  const pageSize = Number(list.dataset.pageSize) || DEFAULT_PAGE_SIZE;
  const chips = Array.from(
    list.querySelectorAll<HTMLElement>('[data-serie-chip]')
  );
  const search = list.querySelector<HTMLInputElement>('[data-sermons-search]');
  const preacher = list.querySelector<HTMLSelectElement>(
    '[data-sermons-preacher]'
  );
  const book = list.querySelector<HTMLSelectElement>('[data-sermons-book]');
  const more = list.querySelector<HTMLElement>('[data-sermons-more]');
  const moreWrap = list.querySelector<HTMLElement>('[data-sermons-more-wrap]');
  const empty = list.querySelector<HTMLElement>('[data-sermons-empty]');
  const searchTexts = new Map(
    cards.map((card) => [card, normalize(card.dataset.search ?? '')])
  );

  const known = new Set(chips.map((chip) => chip.dataset.serieChip ?? ''));
  const fromUrl = new URL(location.href).searchParams.get(SERIES_PARAM) ?? '';
  const state: FilterState = {
    series: known.has(fromUrl) ? fromUrl : '',
    preacher: preacher?.value ?? '',
    book: book?.value ?? '',
    query: normalize(search?.value.trim() ?? ''),
    limit: pageSize,
  };

  const matches = (card: HTMLElement): boolean => {
    const { series, preacher: who, book: code, query } = state;
    if (series && card.dataset.series !== series) return false;
    if (who && card.dataset.preacher !== who) return false;
    if (code && !(card.dataset.books ?? '').split(' ').includes(code))
      return false;
    return !query || (searchTexts.get(card) ?? '').includes(query);
  };

  const render = (): void => {
    let shown = 0;
    for (const card of cards) {
      const match = matches(card);
      if (match) shown += 1;
      card.hidden = !(match && shown <= state.limit);
    }
    if (moreWrap) moreWrap.hidden = shown <= state.limit;
    if (empty) empty.hidden = shown > 0;
    for (const chip of chips) {
      const on = (chip.dataset.serieChip ?? '') === state.series;
      chip.dataset.on = String(on);
      if (on) chip.setAttribute('aria-current', 'page');
      else chip.removeAttribute('aria-current');
    }
  };

  const reset = (): void => {
    state.limit = pageSize;
    render();
  };

  for (const chip of chips) {
    chip.addEventListener(
      'click',
      (event) => {
        // Modified clicks keep the normal link (new tab, etc.).
        const mouse = event as MouseEvent;
        if (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.button)
          return;
        event.preventDefault();
        state.series = chip.dataset.serieChip ?? '';
        const url = new URL(location.href);
        if (state.series) url.searchParams.set(SERIES_PARAM, state.series);
        else url.searchParams.delete(SERIES_PARAM);
        history.replaceState(history.state, '', url);
        reset();
      },
      { signal }
    );
  }
  search?.addEventListener(
    'input',
    () => {
      state.query = normalize(search.value.trim());
      reset();
    },
    { signal }
  );
  preacher?.addEventListener(
    'change',
    () => {
      state.preacher = preacher.value;
      reset();
    },
    { signal }
  );
  book?.addEventListener(
    'change',
    () => {
      state.book = book.value;
      reset();
    },
    { signal }
  );
  more?.addEventListener(
    'click',
    () => {
      state.limit += pageSize;
      render();
    },
    { signal }
  );

  render();
}
