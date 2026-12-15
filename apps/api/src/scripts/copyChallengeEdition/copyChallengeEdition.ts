// Copies a challenge edition to another year, to run it again (a rehearsal with real content):
//   bun run --filter @ancla/api challenge:copy-edition -- --org el-ancla --from 2025 --to 2026 --starts 2026-12-15 [--activate] [--dry-run]
// Run it from the monorepo root; the root .env (or DATABASE_URL in the environment) picks the database.
// --dry-run does everything and rolls it back. The source edition is not modified, except that
// --activate makes the copy the active one.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(scriptDir, "../../../../../.env") });

const { db } = await import("@ancla/db");
const { runEditionCopy } = await import("./runEditionCopy");

const USAGE =
  "Usage: challenge:copy-edition -- --org <slug> --from <year> --to <year> --starts <YYYY-MM-DD> [--activate] [--dry-run]";

function argument(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main(): Promise<void> {
  const org = argument("org");
  const from = Number(argument("from"));
  const to = Number(argument("to"));
  const starts = argument("starts");
  if (!org || !from || !to || !starts || !/^\d{4}-\d{2}-\d{2}$/.test(starts)) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const dryRun = process.argv.includes("--dry-run");
  const report = await runEditionCopy(db, {
    organizationSlug: org,
    fromYear: from,
    toYear: to,
    startsOn: new Date(`${starts}T00:00:00Z`),
    activate: process.argv.includes("--activate"),
    dryRun,
  });
  const tag = dryRun ? " (dry run: nothing was saved)" : "";
  console.info(
    `Edition ${to}${tag}: ${report.startsOn} → ${report.endsOn}, ${report.devotionals.length} days, ${report.questions} questions, ${report.activated ? "active" : "not active"}`,
  );
  console.table(report.devotionals);
}

try {
  await main();
} finally {
  await db.$disconnect();
}
