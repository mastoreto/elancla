import { describe, expect, test } from "bun:test";
import { maskEmail, memberLabel } from "./maskEmail";

describe("memberLabel", () => {
  test("prefers the name and never shows a full email", () => {
    expect(memberLabel({ displayName: "Ana", email: "ana@x.com" })).toBe("Ana");
    expect(memberLabel({ displayName: null, email: "ana@x.com" })).toBe(
      "a***@x.com",
    );
    expect(memberLabel({ displayName: null, email: null })).toBe("—");
  });

  test("a malformed email is fully hidden", () => {
    expect(maskEmail("nonsense")).toBe("***");
  });
});
