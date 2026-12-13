import { normalizeSearch } from '@ancla/contracts/challenges/challengeSearch';

export interface CitationBook {
  code: string;
  name: string;
  chapters: number;
}

export interface Citation {
  book: string;
  chapter: number;
  verse: number | null;
}

// "Juan 3", "Jn 3:16", "1 Co 13.4": a book, a chapter and maybe a verse.
const CITATION = /^(.+?)\s*(\d+)(?:\s*[:.,]\s*(\d+))?$/;

/** The usual short forms people type, by language, to the book's code. */
const ABBREVIATIONS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  es: {
    gn: 'Gen',
    ex: 'Exod',
    lv: 'Lev',
    nm: 'Num',
    dt: 'Deut',
    jos: 'Josh',
    jue: 'Judg',
    '1s': '1Sam',
    '2s': '2Sam',
    '1r': '1Kgs',
    '2r': '2Kgs',
    neh: 'Neh',
    sal: 'Ps',
    sl: 'Ps',
    pr: 'Prov',
    ec: 'Eccl',
    is: 'Isa',
    jer: 'Jer',
    ez: 'Ezek',
    dn: 'Dan',
    mt: 'Matt',
    mc: 'Mark',
    mr: 'Mark',
    lc: 'Luke',
    jn: 'John',
    hch: 'Acts',
    ro: 'Rom',
    '1co': '1Cor',
    '2co': '2Cor',
    ga: 'Gal',
    ef: 'Eph',
    fil: 'Phil',
    col: 'Col',
    '1ts': '1Thess',
    '2ts': '2Thess',
    '1ti': '1Tim',
    '2ti': '2Tim',
    tit: 'Titus',
    heb: 'Heb',
    stg: 'Jas',
    '1p': '1Pet',
    '2p': '2Pet',
    '1jn': '1John',
    '2jn': '2John',
    '3jn': '3John',
    ap: 'Rev',
  },
  pt: {
    gn: 'Gen',
    ex: 'Exod',
    lv: 'Lev',
    nm: 'Num',
    dt: 'Deut',
    sl: 'Ps',
    pv: 'Prov',
    is: 'Isa',
    jr: 'Jer',
    mt: 'Matt',
    mc: 'Mark',
    lc: 'Luke',
    jo: 'John',
    at: 'Acts',
    rm: 'Rom',
    '1co': '1Cor',
    '2co': '2Cor',
    gl: 'Gal',
    ef: 'Eph',
    fp: 'Phil',
    cl: 'Col',
    hb: 'Heb',
    tg: 'Jas',
    '1jo': '1John',
    ap: 'Rev',
  },
  en: {
    gen: 'Gen',
    ex: 'Exod',
    lev: 'Lev',
    num: 'Num',
    deut: 'Deut',
    ps: 'Ps',
    psa: 'Ps',
    prov: 'Prov',
    isa: 'Isa',
    jer: 'Jer',
    mt: 'Matt',
    mk: 'Mark',
    lk: 'Luke',
    jn: 'John',
    rom: 'Rom',
    '1cor': '1Cor',
    '2cor': '2Cor',
    gal: 'Gal',
    eph: 'Eph',
    phil: 'Phil',
    col: 'Col',
    heb: 'Heb',
    jas: 'Jas',
    '1jn': '1John',
    rev: 'Rev',
  },
};

const compact = (text: string): string =>
  normalizeSearch(text).replace(/[\s.]/g, '');

/** The book a typed name means: a known short form, the full name or the start of one. */
export function findBook(
  text: string,
  books: readonly CitationBook[],
  locale: string
): CitationBook | null {
  const typed = compact(text);
  if (!typed) return null;
  const code = ABBREVIATIONS[locale]?.[typed];
  const byCode = code ? books.find((book) => book.code === code) : undefined;
  return (
    byCode ??
    books.find((book) => compact(book.name) === typed) ??
    books.find((book) => compact(book.name).startsWith(typed)) ??
    null
  );
}

/** A citation as typed ("Jn 3:16", "Salmo 23"), or `null` when it is not one of a real chapter. */
export function parseBibleCitation(
  query: string,
  books: readonly CitationBook[],
  locale: string
): Citation | null {
  const match = CITATION.exec(query.trim());
  if (!match?.[1] || !match[2]) return null;
  const book = findBook(match[1], books, locale);
  const chapter = Number(match[2]);
  if (!book || chapter < 1 || chapter > book.chapters) return null;
  return {
    book: book.code,
    chapter,
    verse: match[3] ? Number(match[3]) : null,
  };
}
