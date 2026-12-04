import { describe, expect, test } from "bun:test";
import { episodeNumberLabel } from "./episodeNumberLabel";

describe("episodeNumberLabel", () => {
  test("joins season and number", () => {
    expect(episodeNumberLabel(2, 5)).toBe("T2 · E5");
  });

  test("says only what is set", () => {
    expect(episodeNumberLabel(null, 5)).toBe("E5");
    expect(episodeNumberLabel(2, null)).toBe("T2");
  });

  test("is null when neither is set", () => {
    expect(episodeNumberLabel(null, null)).toBeNull();
  });
});
