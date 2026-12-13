interface PassageRange {
  book: string;
  chapter: number;
  chapterTo?: number;
}

/** The chapters each book has in the challenge's passages, as `Matt` → {5, 6, 11}. */
export function challengeChapters(
  passages: readonly PassageRange[],
): ReadonlyMap<string, ReadonlySet<number>> {
  const chapters = new Map<string, Set<number>>();
  for (const { book, chapter, chapterTo } of passages) {
    const set = chapters.get(book) ?? new Set<number>();
    for (let current = chapter; current <= (chapterTo ?? chapter); current++)
      set.add(current);
    chapters.set(book, set);
  }
  return chapters;
}
