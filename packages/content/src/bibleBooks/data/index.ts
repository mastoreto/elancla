import en from "./en.json";
import es from "./es.json";
import pt from "./pt.json";

/** The names of the 66 books by OSIS code, per site language (es, en, pt). */
export const BIBLE_BOOK_NAMES: Readonly<
  Record<"es" | "en" | "pt", Record<string, string>>
> = {
  es,
  en,
  pt,
};
