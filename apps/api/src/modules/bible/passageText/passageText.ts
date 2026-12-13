import type { SermonPassage } from "@ancla/contracts";
import { db } from "@ancla/db";
import { BIBLE_VERSION_RV1909 } from "../bibleVersions";
import { formatPassageVerses } from "../utils/formatPassageVerses";
import { isInPassageRange, passageRange } from "../utils/passageRange";

/**
 * The text of a passage in a stored Bible version (RV1909 by default), one verse per line as
 * "chapter:verse text". The passage uses the same OSIS book codes as the sermons. Verse numbers the
 * translation folds into the previous verse are absent from the table and so from the text; an
 * empty string means the version has no verse in that range (for example it was never imported).
 */
export async function passageText(
  passage: SermonPassage,
  version: string = BIBLE_VERSION_RV1909,
): Promise<string> {
  const range = passageRange(passage);
  const rows = await db.bibleVerse.findMany({
    where: {
      version,
      book: passage.book,
      chapter: { gte: range.from.chapter, lte: range.to.chapter },
    },
    orderBy: [{ chapter: "asc" }, { verse: "asc" }],
    select: { chapter: true, verse: true, text: true },
  });
  return formatPassageVerses(
    rows.filter((row) => isInPassageRange(range, row)),
  );
}
