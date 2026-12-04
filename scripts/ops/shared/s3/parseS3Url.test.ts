import { describe, expect, test } from "bun:test";
import { parseS3Url } from "./parseS3Url";

describe("parseS3Url", () => {
  test("splits the bucket from a key with slashes", () => {
    expect(parseS3Url("s3://ancla-backups/daily/2026-12-04.dump.age")).toEqual({
      bucket: "ancla-backups",
      key: "daily/2026-12-04.dump.age",
    });
  });

  test("returns undefined for local paths and incomplete URLs", () => {
    expect(parseS3Url("/tmp/backup.dump.age")).toBeUndefined();
    expect(parseS3Url("s3://only-a-bucket")).toBeUndefined();
    expect(parseS3Url("s3:///no-bucket")).toBeUndefined();
  });
});
