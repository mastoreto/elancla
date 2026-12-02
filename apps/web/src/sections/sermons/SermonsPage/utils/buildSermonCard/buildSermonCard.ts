import type { PublicSermonSummary } from '@ancla/content';
import { formatDuration } from 'src/utils/formatDuration';
import { formatPassage } from 'src/utils/formatPassage';
import { formatPreachedOn } from 'src/utils/formatPreachedOn';
import type { SermonCardView } from '../../types';

interface BuildSermonCardContext {
  /** BCP 47 tag used to format the date. */
  lang: string;
  /** Localized name of each Bible book, by code. */
  bookNames: Readonly<Record<string, string>>;
}

/** Turns an API summary into what a card shows; the book name falls back to its code. */
export function buildSermonCard(
  sermon: PublicSermonSummary,
  { lang, bookNames }: BuildSermonCardContext
): SermonCardView {
  const passages = sermon.passages.map((passage) =>
    formatPassage(passage, bookNames[passage.book] ?? passage.book)
  );
  const bookCodes = [...new Set(sermon.passages.map(({ book }) => book))];
  const preacher = sermon.preacher?.name ?? null;
  const seriesTitle = sermon.series?.title ?? null;

  return {
    slug: sermon.slug,
    title: sermon.title,
    dateLabel: formatPreachedOn(sermon.preachedOn, lang),
    durationLabel: formatDuration(sermon.durationSeconds),
    preacher,
    seriesSlug: sermon.series?.slug ?? null,
    seriesTitle,
    passages,
    bookCodes,
    cover: sermon.cover,
    searchText: [sermon.title, preacher, seriesTitle, ...passages]
      .filter(Boolean)
      .join(' '),
  };
}
