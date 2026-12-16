import type { BibleBlock } from "@ancla/content";
import type { PassageVerse } from "../formatPassageVerses";

/**
 * The verses of a chapter as YouVersion lays it out: the text after each verse label belongs to
 * that verse, even across paragraph or poetry breaks. Headings (psalm titles) are left out.
 */
export function chapterVerses(
  chapter: number,
  blocks: readonly BibleBlock[],
): PassageVerse[] {
  const verses: PassageVerse[] = [];
  for (const block of blocks) {
    if (block.kind === "title") continue;
    for (const span of block.spans) {
      if (span.verse !== undefined) {
        verses.push({ chapter, verse: span.verse, text: "" });
        continue;
      }
      const current = verses.at(-1);
      if (current) current.text += span.text;
    }
    const last = verses.at(-1);
    if (last) last.text += " ";
  }
  return verses
    .map((verse) => ({
      ...verse,
      text: verse.text.replace(/\s+/g, " ").trim(),
    }))
    .filter((verse) => verse.text !== "");
}
