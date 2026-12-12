import { describe, expect, test } from "bun:test";
import { normalizePrompt } from "./normalizePrompt";

describe("normalizePrompt", () => {
  test("ignores case, accents, punctuation and spacing", () => {
    expect(normalizePrompt("¿Qué  dice Efesios 1:7?")).toBe(
      normalizePrompt("que dice efesios 1 7"),
    );
  });

  test("keeps different questions apart", () => {
    expect(normalizePrompt("¿Quién escribe?")).not.toBe(
      normalizePrompt("¿A quién escribe?"),
    );
  });
});
