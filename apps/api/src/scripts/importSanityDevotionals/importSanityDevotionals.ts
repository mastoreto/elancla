// One-off import of the summer challenge devotionals from the legacy Sanity project (D-61; Sanity
// stays untouched, it is only read):
//   bun run --filter @ancla/api import:devotionals -- --org el-ancla [--project 876cr2rq] [--dataset production] [--dry-run] [--skip-images]
// It is idempotent: a devotional already imported (by its Sanity id) is skipped. With --dry-run
// it prints what it would do and writes nothing. It needs the database and, to store the images,
// the media bucket of the environment it runs against.
// Run it from the monorepo root; the root .env is loaded before anything touches the database.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { readImportArguments } from "./utils/readImportArguments";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(scriptDir, "../../../../../.env") });

const { db } = await import("@ancla/db");
const { runSanityDevotionalImport } = await import(
  "./runSanityDevotionalImport"
);

const USAGE =
  "Usage: bun run --filter @ancla/api import:devotionals -- --org <slug> [--project <id>] [--dataset <name>] [--dry-run] [--skip-images]";

async function main(): Promise<void> {
  const args = readImportArguments(process.argv.slice(2));
  if (!args.org) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const report = await runSanityDevotionalImport({
    organizationSlug: args.org,
    project: args.project,
    dataset: args.dataset,
    dryRun: args.dryRun,
    skipImages: args.skipImages,
  });
  const tag = args.dryRun ? " (dry run)" : "";
  console.info(
    `Editions created${tag}: ${report.editionsCreated.join(", ") || "none"}`,
  );
  console.info(
    `Editions reused: ${report.editionsReused.join(", ") || "none"}`,
  );
  console.table(
    report.devotionals.map((devotional) => ({
      year: devotional.year,
      day: devotional.day,
      title: devotional.title,
      state: devotional.skipped ? "skipped" : devotional.state,
      author: `${devotional.author}${devotional.newAuthor ? " (new)" : ""}`,
      passage: devotional.passage ?? "FAIL",
      images: devotional.images,
      warnings: devotional.warnings.join("; "),
    })),
  );
  const done = report.devotionals.filter((devotional) => !devotional.skipped);
  console.info(
    `${args.dryRun ? "Would import" : "Imported"} ${done.length} devotional(s); skipped ${report.devotionals.length - done.length}.`,
  );
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
