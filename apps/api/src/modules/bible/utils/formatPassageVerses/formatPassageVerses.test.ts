import { describe, expect, test } from "bun:test";
import { formatPassageVerses } from "./formatPassageVerses";

describe("formatPassageVerses", () => {
  test("prefixes every verse with chapter:verse, one per line", () => {
    expect(
      formatPassageVerses([
        { chapter: 2, verse: 8, text: "Porque por gracia" },
        { chapter: 2, verse: 9, text: "No por obras" },
      ]),
    ).toBe("2:8 Porque por gracia\n2:9 No por obras");
  });

  test("is empty without verses", () => {
    expect(formatPassageVerses([])).toBe("");
  });
});
