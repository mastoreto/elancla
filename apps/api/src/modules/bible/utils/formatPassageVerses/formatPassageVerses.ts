export interface PassageVerse {
  chapter: number;
  verse: number;
  text: string;
}

/** One verse per line, prefixed with its reference ("3:16 Porque de tal manera..."), so a reader (or a model) can cite it. */
export function formatPassageVerses(verses: readonly PassageVerse[]): string {
  return verses
    .map(({ chapter, verse, text }) => `${chapter}:${verse} ${text}`)
    .join("\n");
}
