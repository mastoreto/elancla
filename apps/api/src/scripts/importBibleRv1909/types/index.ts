/** The bundled dataset: per OSIS book code, the verse texts of each chapter (index 0 is verse 1). */
export type BibleDataset = Record<string, string[][]>;

export interface BibleVerseRow {
  version: string;
  book: string;
  chapter: number;
  verse: number;
  text: string;
}
