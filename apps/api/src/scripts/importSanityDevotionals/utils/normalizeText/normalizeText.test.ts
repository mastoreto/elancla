import { describe, expect, test } from "bun:test";
import { normalizeText, toSlug } from "./normalizeText";

describe("normalizeText", () => {
  test("drops accents, case and extra spaces", () => {
    expect(normalizeText("  Efésios   2 ")).toBe("efesios 2");
    expect(normalizeText("María Celia")).toBe("maria celia");
  });

  test("builds a valid slug", () => {
    expect(toSlug(" ¿Qué exige de mí mi fé?", 80)).toBe(
      "que-exige-de-mi-mi-fe",
    );
    expect(toSlug("a b c", 3)).toBe("a-b");
  });
});
