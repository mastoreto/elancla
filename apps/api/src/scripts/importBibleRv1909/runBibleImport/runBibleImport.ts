import { db } from "@ancla/db";
import { uuidV7 } from "../../../core/ids";
import type { BibleVerseRow } from "../types";

/** Rows per statement: well under the 65 535 bind-parameter limit (6 columns each). */
const BATCH_SIZE = 1000;

async function upsertBatch(batch: readonly BibleVerseRow[]): Promise<void> {
  await db.$executeRaw`
    INSERT INTO bible_verses (id, version, book, chapter, verse, text)
    SELECT * FROM unnest(
      ${batch.map(() => uuidV7())}::uuid[],
      ${batch.map((row) => row.version)}::text[],
      ${batch.map((row) => row.book)}::text[],
      ${batch.map((row) => row.chapter)}::int[],
      ${batch.map((row) => row.verse)}::int[],
      ${batch.map((row) => row.text)}::text[]
    )
    ON CONFLICT (version, book, chapter, verse) DO UPDATE SET text = EXCLUDED.text
    WHERE bible_verses.text IS DISTINCT FROM EXCLUDED.text
  `;
}

/** Upserts the verses in batches; running it again leaves the same rows. */
export async function runBibleImport(
  rows: readonly BibleVerseRow[],
): Promise<void> {
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    await upsertBatch(rows.slice(start, start + BATCH_SIZE));
  }
}
