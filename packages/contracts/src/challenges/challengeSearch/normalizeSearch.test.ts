import { expect, test } from "bun:test";
import { normalizeSearch } from "./normalizeSearch";

test("drops accents, case and spaces", () => {
  expect(normalizeSearch("  Génesis ÉL ")).toBe("genesis el");
});
