import { describe, expect, test } from "bun:test";
import { normalizeEmail } from "./normalizeEmail";

describe("normalizeEmail", () => {
  test("trims and lowercases", () => {
    expect(normalizeEmail("  Ana@Example.TEST ")).toBe("ana@example.test");
  });
});
