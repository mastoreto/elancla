import { describe, expect, test } from "bun:test";
import { deriveRegion, readS3Connection } from "./readS3Connection";

describe("deriveRegion", () => {
  test("takes the region from a Backblaze B2 endpoint", () => {
    expect(deriveRegion("https://s3.us-west-004.backblazeb2.com")).toBe(
      "us-west-004",
    );
  });

  test("falls back to us-east-1 for any other endpoint", () => {
    expect(deriveRegion("http://localhost:9000")).toBe("us-east-1");
  });
});

describe("readS3Connection", () => {
  test("builds the connection from the backup variables", () => {
    expect(
      readS3Connection({
        BACKUP_S3_ENDPOINT: "http://localhost:9000",
        BACKUP_S3_KEY_ID: "key",
        BACKUP_S3_SECRET: "secret",
      }),
    ).toEqual({
      endpoint: "http://localhost:9000",
      region: "us-east-1",
      accessKeyId: "key",
      secretAccessKey: "secret",
    });
  });

  test("fails naming the variables when one is missing", () => {
    expect(() =>
      readS3Connection({ BACKUP_S3_ENDPOINT: "http://localhost:9000" }),
    ).toThrow("BACKUP_S3_KEY_ID");
  });
});
