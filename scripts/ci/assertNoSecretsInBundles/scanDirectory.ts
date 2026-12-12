import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  findSecrets,
  type ScanOptions,
  type SecretFinding,
} from "./findSecrets";

/** Binary formats that cannot carry a key in the clear. Hermes bytecode (`.hbc`) does, so it is scanned. */
const SKIPPED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".avif",
  ".gif",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".mp4",
]);

function extensionOf(file: string): string {
  const dot = file.lastIndexOf(".");
  return dot === -1 ? "" : file.slice(dot).toLowerCase();
}

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? listFiles(path) : [path];
    }),
  );
  return nested.flat();
}

/** Every secret found under `directory`; a missing directory is an error (nothing was checked). */
export async function scanDirectory(
  directory: string,
  options: ScanOptions,
): Promise<SecretFinding[]> {
  const files = (await listFiles(directory)).filter(
    (file) => !SKIPPED_EXTENSIONS.has(extensionOf(file)),
  );
  const findings = await Promise.all(
    files.map(async (file) => {
      // latin1 keeps every byte, so a key stored in a binary bundle is found as is.
      const content = (await readFile(file)).toString("latin1");
      return findSecrets(content, options).map((rule) => ({ file, rule }));
    }),
  );
  return findings.flat();
}
