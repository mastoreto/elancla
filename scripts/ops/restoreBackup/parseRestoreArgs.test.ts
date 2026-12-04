import { describe, expect, test } from "bun:test";
import { parseRestoreArgs } from "./parseRestoreArgs";

describe("parseRestoreArgs", () => {
  test("reads the three required flags", () => {
    expect(
      parseRestoreArgs([
        "--file",
        "s3://backups/daily/a.dump.age",
        "--identity",
        "/keys/ancla.key",
        "--target",
        "postgresql://u:p@localhost/restored",
      ]),
    ).toEqual({
      file: "s3://backups/daily/a.dump.age",
      identityPath: "/keys/ancla.key",
      targetUrl: "postgresql://u:p@localhost/restored",
    });
  });

  test("fails with the usage when a flag is missing", () => {
    expect(() =>
      parseRestoreArgs(["--file", "a.age", "--identity", "k"]),
    ).toThrow("Usage:");
  });
});
