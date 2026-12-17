import { describe, expect, test } from "bun:test";
import { parseCollapsedSections } from "./useCollapsedSections";

describe("parseCollapsedSections", () => {
  test("keeps the saved labels", () => {
    expect(parseCollapsedSections('["Tesorería","Contenido"]')).toEqual(["Tesorería", "Contenido"]);
  });

  test("treats missing, broken or foreign values as no folded section", () => {
    expect(parseCollapsedSections(null)).toEqual([]);
    expect(parseCollapsedSections("{oops")).toEqual([]);
    expect(parseCollapsedSections('{"a":1}')).toEqual([]);
    expect(parseCollapsedSections('["Gobierno",3]')).toEqual(["Gobierno"]);
  });
});
