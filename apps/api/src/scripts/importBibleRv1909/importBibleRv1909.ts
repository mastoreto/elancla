// One-off import of the Reina-Valera 1909 (public domain) into bible_verses (plan 1.14):
//   bun run --filter @ancla/api import:bible [-- --file <dataset.json>] [--dry-run]
// Idempotent: it upserts by (version, book, chapter, verse), so it is safe to run again. Without
// --file it loads the dataset bundled in data/rv1909.json. See README.md for the source and license.
// Run it from the monorepo root; the root .env is loaded before anything touches the database.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(scriptDir, "../../../../../.env") });

const { db } = await import("@ancla/db");
const { BIBLE_VERSION_RV1909 } = await import("../../modules/bible");
const { loadBibleDataset } = await import("./loadBibleDataset");
const { runBibleImport } = await import("./runBibleImport");
const { flattenBibleDataset } = await import("./utils/flattenBibleDataset");

const USAGE =
  "Usage: bun run --filter @ancla/api import:bible [-- --file <dataset.json>] [--dry-run]";

function readOption(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main(): Promise<void> {
  if (process.argv.includes("--help")) {
    console.info(USAGE);
    return;
  }
  const dryRun = process.argv.includes("--dry-run");
  const rows = flattenBibleDataset(
    await loadBibleDataset(readOption("--file")),
    BIBLE_VERSION_RV1909,
  );
  console.info(
    `${rows.length} verses of ${BIBLE_VERSION_RV1909}${dryRun ? " (dry run)" : ""}`,
  );
  if (dryRun) return;
  await runBibleImport(rows);
  const stored = await db.bibleVerse.count({
    where: { version: BIBLE_VERSION_RV1909 },
  });
  console.info(`Stored ${stored} verses of ${BIBLE_VERSION_RV1909}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
