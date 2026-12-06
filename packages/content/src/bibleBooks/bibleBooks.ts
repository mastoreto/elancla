import { BIBLE_BOOK_NAMES } from "./data";
import { formatPassage, type PassageParts } from "./formatPassage";

type SiteLocale = keyof typeof BIBLE_BOOK_NAMES;

const isSiteLocale = (locale: string): locale is SiteLocale =>
  locale in BIBLE_BOOK_NAMES;

/** The localized name of a book (Spanish when the locale is not one of the sites'). */
export function bibleBookName(code: string, locale: string): string {
  const names = BIBLE_BOOK_NAMES[isSiteLocale(locale) ? locale : "es"];
  return names[code] ?? code;
}

/** A passage as it is cited in `locale`: `Efesios 2:1-9`. */
export function formatPassageIn(
  passage: PassageParts & { book: string },
  locale: string,
): string {
  return formatPassage(passage, bibleBookName(passage.book, locale));
}
