interface BookChapters {
  code: string;
  chapters: number;
}

export interface ChapterRef {
  book: string;
  chapter: number;
}

/**
 * The chapter before (`-1`) or after (`1`) one, crossing into the neighbouring book; `null` past
 * Genesis 1 or Revelation 22 (or for a book that is not in `books`).
 */
export function adjacentChapter(
  books: readonly BookChapters[],
  { book, chapter }: ChapterRef,
  step: -1 | 1
): ChapterRef | null {
  const index = books.findIndex((item) => item.code === book);
  const current = books[index];
  if (!current) return null;
  const target = chapter + step;
  if (target >= 1 && target <= current.chapters)
    return { book, chapter: target };
  const neighbour = books[index + step];
  if (!neighbour) return null;
  return { book: neighbour.code, chapter: step === 1 ? 1 : neighbour.chapters };
}
