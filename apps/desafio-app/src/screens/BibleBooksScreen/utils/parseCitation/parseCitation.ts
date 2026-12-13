import { normalizeSearch } from '@ancla/contracts/challenges/challengeSearch';
import { BIBLE_BOOKS } from '@ancla/contracts/sermons/bibleBooks';

export interface Citation {
  book: string;
  chapter: number | null;
}

// "1 Corintios 13", "jn 3:16", "Salmo 23", "mateo".
const CITATION = /^(\d?\s*[^\d:]+?)\s*(\d+)?(?::\d+(?:-\d+)?)?$/;
const vowelless = (text: string): string => text.replace(/[aeiou\s]/g, '');

/**
 * The book (and chapter) a search names, by the start of the book's name or of its consonants
 * ("jn" → Juan, "mt" → Mateo); `null` when nothing matches or the chapter does not exist.
 */
export function parseCitation(
  query: string,
  nameOf: (code: string) => string
): Citation | null {
  const match = normalizeSearch(query).match(CITATION);
  const token = match?.[1]?.trim().replace(/\s+/g, ' ');
  if (!token || token.length < 2) return null;
  const names = BIBLE_BOOKS.map((item) => ({
    item,
    name: normalizeSearch(nameOf(item.code)),
  }));
  // The closest match wins: the name itself, then its start, then its consonants ("jn" is Juan, not Jonás).
  const tests = [
    (name: string) => name === token,
    (name: string) => name.startsWith(token),
    (name: string) => vowelless(name) === vowelless(token),
    (name: string) => vowelless(name).startsWith(vowelless(token)),
  ];
  const book = tests
    .map((test) => names.find(({ name }) => test(name))?.item)
    .find(Boolean);
  if (!book) return null;
  const chapter = match?.[2] ? Number(match[2]) : null;
  if (chapter !== null && (chapter < 1 || chapter > book.chapters)) return null;
  return { book: book.code, chapter };
}
