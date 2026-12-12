import { db } from "@ancla/db";
import { BIBLE_VERSION_RV1909 } from "../../../modules/bible";
import { loadBibleDataset } from "../loadBibleDataset";
import { runBibleImport } from "../runBibleImport";
import { flattenBibleDataset } from "../utils/flattenBibleDataset";

/**
 * Loads the bundled RV1909 when the table does not hold all of it yet; a no-op afterwards. It is
 * what the e2e seed calls, so CI and local e2e always have the text without a manual step.
 * Returns how many verses it wrote (0 when it was already complete).
 */
export async function ensureBibleVerses(): Promise<number> {
  const rows = flattenBibleDataset(
    await loadBibleDataset(),
    BIBLE_VERSION_RV1909,
  );
  const stored = await db.bibleVerse.count({
    where: { version: BIBLE_VERSION_RV1909 },
  });
  if (stored === rows.length) return 0;
  await runBibleImport(rows);
  return rows.length;
}
