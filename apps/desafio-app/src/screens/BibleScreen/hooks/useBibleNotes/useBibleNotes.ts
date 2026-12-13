import { usePreference } from '../../../../hooks';
import type { HighlightColor } from '../../components/ChapterText';

type Highlights = Record<string, HighlightColor>;

const COLORS: readonly string[] = ['sun', 'sky', 'ember'];
const isHighlights = (value: unknown): value is Highlights =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every(
    (color) => typeof color === 'string' && COLORS.includes(color)
  );
const isList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** `Matt.11.28`: how a verse is kept (the same verse in every version). */
export const verseKey = (
  book: string,
  chapter: number,
  verse: number
): string => `${book}.${chapter}.${verse}`;

/** The verses the person highlighted and saved on this phone. */
export function useBibleNotes(): {
  highlights: Highlights;
  bookmarks: string[];
  setHighlight: (key: string, color: HighlightColor | null) => void;
  toggleBookmark: (key: string) => void;
} {
  const [highlights, setHighlights] = usePreference<Highlights>(
    'bible-highlights',
    {},
    isHighlights
  );
  const [bookmarks, setBookmarks] = usePreference<string[]>(
    'bible-bookmarks',
    [],
    isList
  );
  return {
    highlights,
    bookmarks,
    setHighlight: (key, color) => {
      const { [key]: _removed, ...rest } = highlights;
      setHighlights(color ? { ...rest, [key]: color } : rest);
    },
    toggleBookmark: (key) =>
      setBookmarks(
        bookmarks.includes(key)
          ? bookmarks.filter((item) => item !== key)
          : [...bookmarks, key]
      ),
  };
}
