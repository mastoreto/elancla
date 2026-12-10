// Erases anonymous challenge participants not seen for the retention period (D-62):
//   bun run --filter @ancla/api challenge:purge
// Run it from the monorepo root; the root .env is loaded before anything touches the database.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(scriptDir, "../../../../../.env") });

const { db } = await import("@ancla/db");
const { purgeAnonymousParticipants } = await import(
  "../../modules/challengeParticipants"
);

try {
  const purged = await purgeAnonymousParticipants(new Date());
  console.info(`Purged ${purged} anonymous participant(s).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
