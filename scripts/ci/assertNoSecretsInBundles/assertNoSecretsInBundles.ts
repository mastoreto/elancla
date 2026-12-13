import { scanDirectory } from "./scanDirectory";

/*
 * Fails when something that ships to a browser or a phone carries a secret (D-63, WS5).
 *
 *   bun scripts/ci/assertNoSecretsInBundles/assertNoSecretsInBundles.ts \
 *     --public apps/desafio/dist/client --public apps/desafio-app/dist \
 *     --any apps/desafio/dist/server
 *
 * `--public` directories are what users download: no secret shapes, no server-only variable names.
 * `--any` directories (the site's server build) may name its variables but must not hold a value.
 */

const PUBLIC_FLAG = "--public";
const ANY_FLAG = "--any";

interface Target {
  directory: string;
  refuseServerNames: boolean;
}

function parseTargets(args: readonly string[]): Target[] {
  const targets: Target[] = [];
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index];
    const directory = args[index + 1];
    if ((flag !== PUBLIC_FLAG && flag !== ANY_FLAG) || !directory)
      throw new Error(
        `Usage: ${PUBLIC_FLAG}|${ANY_FLAG} <directory> (repeatable)`,
      );
    targets.push({ directory, refuseServerNames: flag === PUBLIC_FLAG });
  }
  if (targets.length === 0) throw new Error("Nothing to scan");
  return targets;
}

async function main(): Promise<void> {
  const targets = parseTargets(process.argv.slice(2));
  let leaks = 0;
  for (const target of targets) {
    const findings = await scanDirectory(target.directory, {
      refuseServerNames: target.refuseServerNames,
      env: process.env,
    });
    for (const finding of findings) {
      leaks += 1;
      console.error(`::error file=${finding.file}::contains ${finding.rule}`);
    }
    console.log(`${target.directory}: ${findings.length} finding(s)`);
  }
  if (leaks > 0) process.exit(1);
}

if (import.meta.main) await main();
