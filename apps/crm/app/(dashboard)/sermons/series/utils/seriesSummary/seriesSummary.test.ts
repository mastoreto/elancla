import { describe, expect, test } from "bun:test";
import { describeSeriesCount, describeSeriesRange } from "./seriesSummary";

describe("describeSeriesCount", () => {
  test("counts the live sermons", () => {
    expect(describeSeriesCount({ sermonCount: 0, plannedCount: null })).toBe("Sin sermones");
    expect(describeSeriesCount({ sermonCount: 1, plannedCount: null })).toBe("1 sermón");
    expect(describeSeriesCount({ sermonCount: 4, plannedCount: null })).toBe("4 sermones");
  });

  test("with a planned total it says how far along the series is", () => {
    expect(describeSeriesCount({ sermonCount: 4, plannedCount: 12 })).toBe("4 de 12 sermones");
    expect(describeSeriesCount({ sermonCount: 0, plannedCount: 8 })).toBe("0 de 8 sermones");
  });
});

describe("describeSeriesRange", () => {
  test("is empty while the series has no sermons", () => {
    expect(describeSeriesRange({ firstPreachedOn: null, lastPreachedOn: null })).toBeNull();
  });

  test("joins the first and the last date, or shows one when they match", () => {
    expect(
      describeSeriesRange({ firstPreachedOn: "2026-01-04", lastPreachedOn: "2026-02-01" }),
    ).toBe("4 ene 2026 – 1 feb 2026");
    expect(
      describeSeriesRange({ firstPreachedOn: "2026-01-04", lastPreachedOn: "2026-01-04" }),
    ).toBe("4 ene 2026");
  });
});
