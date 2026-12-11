import { describe, expect, test } from "bun:test";
import { invalidEditionTabs } from "./editionFormTab";

describe("invalidEditionTabs", () => {
  test("lists each tab with an error once, in tab order", () => {
    expect(invalidEditionTabs({ readings: "x", title: "x", year: "x", endsOn: "x" })).toEqual([
      "general",
      "textos",
      "plan",
    ]);
  });

  test("is empty without errors", () => {
    expect(invalidEditionTabs({})).toEqual([]);
  });
});
