import { describe, expect, test } from "bun:test";
import { readImportArguments } from "./readImportArguments";

describe("readImportArguments", () => {
  test("defaults to the legacy project and dataset", () => {
    expect(readImportArguments(["--org", "el-ancla"])).toEqual({
      org: "el-ancla",
      project: "876cr2rq",
      dataset: "production",
      dryRun: false,
      skipImages: false,
    });
  });

  test("reads overrides and --dry-run", () => {
    const parsed = readImportArguments([
      "--org",
      "x",
      "--project",
      "p",
      "--dataset",
      "d",
      "--dry-run",
    ]);
    expect(parsed).toMatchObject({ project: "p", dataset: "d", dryRun: true });
  });

  test("reads --skip-images", () => {
    expect(
      readImportArguments(["--org", "x", "--skip-images"]).skipImages,
    ).toBe(true);
  });
});
