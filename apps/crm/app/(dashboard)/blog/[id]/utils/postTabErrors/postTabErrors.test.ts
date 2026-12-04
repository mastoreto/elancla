import { describe, expect, test } from "bun:test";
import { findLocaleWithErrors, listTabsWithErrors } from "./postTabErrors";

const errors = {
  translations: { es: { seoTitle: "largo" }, en: { title: "falta" } },
  general: { cover: "falta", categoryId: "falta" },
};

describe("post tab errors", () => {
  test("each error lands in its tab, in display order", () => {
    expect(listTabsWithErrors(errors)).toEqual(["content", "details", "cover", "seo"]);
    expect(listTabsWithErrors({ translations: {}, general: {} })).toEqual([]);
  });

  test("the language to open depends on the tab", () => {
    expect(findLocaleWithErrors(errors, "content", ["es", "en"])).toBe("en");
    expect(findLocaleWithErrors(errors, "seo", ["es", "en"])).toBe("es");
    expect(findLocaleWithErrors(errors, "details", ["es", "en"])).toBeUndefined();
  });
});
