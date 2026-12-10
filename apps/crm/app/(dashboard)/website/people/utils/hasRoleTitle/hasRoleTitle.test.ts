import { describe, expect, test } from "bun:test";
import { hasRoleTitle } from "./hasRoleTitle";

describe("hasRoleTitle", () => {
  test("is false when every title is empty or blank", () => {
    expect(hasRoleTitle({})).toBe(false);
    expect(hasRoleTitle({ es: "", en: "   " })).toBe(false);
  });

  test("is true when any language has a title", () => {
    expect(hasRoleTitle({ es: "", en: "Pastor" })).toBe(true);
  });
});
