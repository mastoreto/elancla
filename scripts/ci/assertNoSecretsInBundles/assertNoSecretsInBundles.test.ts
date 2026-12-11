import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findSecrets, scanDirectory } from "./index";

const SITE_KEY = `sk_01a26714-c95e-75ce-bbd7-f508535f70e0_${"A".repeat(43)}`;
const publicOptions = { refuseServerNames: true, env: {} };
const serverOptions = { refuseServerNames: false, env: {} };

describe("findSecrets", () => {
  test("finds a site key by its shape", () => {
    expect(findSecrets(`fetch("${SITE_KEY}")`, serverOptions)).toHaveLength(1);
  });

  test("a clean bundle has no findings", () => {
    expect(findSecrets("const answer = 42;", publicOptions)).toEqual([]);
  });

  test("public output must not name server-only variables, a server build may", () => {
    const code = "process.env.CHALLENGE_SITE_API_KEY";
    expect(findSecrets(code, publicOptions)).toHaveLength(1);
    expect(findSecrets(code, serverOptions)).toEqual([]);
  });

  test("finds the literal value of a secret from the environment", () => {
    const env = { VAPID_PRIVATE_KEY: "a-very-long-private-value" };
    expect(
      findSecrets("x a-very-long-private-value y", { ...serverOptions, env }),
    ).toEqual(["the value of VAPID_PRIVATE_KEY"]);
  });

  test("ignores a short or empty value (it would match by chance)", () => {
    const env = { CHALLENGE_SITE_API_KEY: "short" };
    expect(findSecrets("a short thing", { ...serverOptions, env })).toEqual([]);
  });

  test("finds private key blocks", () => {
    expect(
      findSecrets("-----BEGIN PRIVATE KEY-----", serverOptions),
    ).toHaveLength(1);
  });
});

describe("scanDirectory", () => {
  let root: string;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), "bundles-"));
    await mkdir(join(root, "assets"));
    await writeFile(join(root, "assets", "clean.js"), "console.log(1)");
    await writeFile(join(root, "assets", "leak.js"), `const k="${SITE_KEY}"`);
    await writeFile(join(root, "assets", "image.png"), SITE_KEY);
  });

  afterAll(() => rm(root, { recursive: true, force: true }));

  test("reports the file that leaks and skips images", async () => {
    const findings = await scanDirectory(root, serverOptions);
    expect(findings.map((finding) => finding.file)).toEqual([
      join(root, "assets", "leak.js"),
    ]);
  });

  test("a missing directory is an error, not a pass", async () => {
    await expect(
      scanDirectory(join(root, "nope"), serverOptions),
    ).rejects.toThrow();
  });
});
