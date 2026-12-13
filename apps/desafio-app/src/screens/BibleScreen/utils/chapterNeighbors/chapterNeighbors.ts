import { BIBLE_BOOKS } from '@ancla/contracts/sermons/bibleBooks';

export interface ChapterRef {
  book: string;
  chapter: number;
}

/** The chapters before and after one, crossing into the next or previous book. */
export function chapterNeighbors({ book, chapter }: ChapterRef): {
  previous: ChapterRef | null;
  next: ChapterRef | null;
} {
  const index = BIBLE_BOOKS.findIndex((item) => item.code === book);
  const current = BIBLE_BOOKS[index];
  if (!current) return { previous: null, next: null };
  const before = BIBLE_BOOKS[index - 1];
  const after = BIBLE_BOOKS[index + 1];
  const previous =
    chapter > 1
      ? { book, chapter: chapter - 1 }
      : before
        ? { book: before.code, chapter: before.chapters }
        : null;
  const next =
    chapter < current.chapters
      ? { book, chapter: chapter + 1 }
      : after
        ? { book: after.code, chapter: 1 }
        : null;
  return { previous, next };
}
