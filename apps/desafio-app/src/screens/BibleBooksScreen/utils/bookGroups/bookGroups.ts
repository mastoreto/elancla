import { BIBLE_BOOKS } from '@ancla/contracts/sermons/bibleBooks';

export type BookGroup =
  | 'law'
  | 'history'
  | 'poetry'
  | 'majorProphets'
  | 'minorProphets'
  | 'gospels'
  | 'acts'
  | 'general';

// Where each group starts in the canon (index of its first book) and its testament.
const GROUP_STARTS: readonly [BookGroup, number, 'old' | 'new'][] = [
  ['law', 0, 'old'],
  ['history', 5, 'old'],
  ['poetry', 17, 'old'],
  ['majorProphets', 22, 'old'],
  ['minorProphets', 27, 'old'],
  ['gospels', 39, 'new'],
  ['acts', 43, 'new'],
  ['general', 57, 'new'],
];

export interface BookGroupEntry {
  group: BookGroup;
  testament: 'old' | 'new';
  books: { code: string; chapters: number }[];
}

/** The books of the canon in the picker's groups (Pentateuco, Evangelios…), in canonical order. */
export function bookGroups(): BookGroupEntry[] {
  return GROUP_STARTS.map(([group, start, testament], index) => ({
    group,
    testament,
    books: BIBLE_BOOKS.slice(
      start,
      GROUP_STARTS[index + 1]?.[1] ?? BIBLE_BOOKS.length
    ).map((book) => ({
      code: book.code,
      chapters: book.chapters,
    })),
  }));
}
