import { describe, expect, test } from "bun:test";
import { createSermonBody } from "@ancla/contracts";
import {
  isSeriesChoiceValid,
  NO_SERIES_CHOICE,
  seriesChoiceFromSelectValue,
  seriesChoiceToSelectValue,
  toCreateSermonBody,
} from "./seriesChoice";

const SERIES_ID = "0190a0b2-4c1d-7000-8000-000000000003";

describe("seriesChoice select mapping", () => {
  test("every kind goes to a select value and back", () => {
    for (const choice of [
      NO_SERIES_CHOICE,
      { kind: "existing", seriesId: SERIES_ID } as const,
      { kind: "new", title: "" } as const,
    ]) {
      const value = seriesChoiceToSelectValue(choice);
      expect(seriesChoiceFromSelectValue(value, NO_SERIES_CHOICE)).toEqual(choice);
    }
  });

  test("picking the new series again keeps the typed name", () => {
    const typed = { kind: "new", title: "Romanos" } as const;
    expect(seriesChoiceFromSelectValue("new", typed)).toEqual(typed);
  });
});

describe("isSeriesChoiceValid", () => {
  test("a new series needs a name that is not blank", () => {
    expect(isSeriesChoiceValid({ kind: "new", title: "  " })).toBe(false);
    expect(isSeriesChoiceValid({ kind: "new", title: "Romanos" })).toBe(true);
    expect(isSeriesChoiceValid({ kind: "new", title: "x".repeat(81) })).toBe(false);
  });

  test("no series and an existing one are always valid", () => {
    expect(isSeriesChoiceValid(NO_SERIES_CHOICE)).toBe(true);
    expect(isSeriesChoiceValid({ kind: "existing", seriesId: SERIES_ID })).toBe(true);
  });
});

describe("toCreateSermonBody", () => {
  test("sends only the series field of the choice, and the contract accepts each", () => {
    const none = toCreateSermonBody(" dQw4w9WgXcQ ", NO_SERIES_CHOICE);
    const existing = toCreateSermonBody("dQw4w9WgXcQ", { kind: "existing", seriesId: SERIES_ID });
    const created = toCreateSermonBody("dQw4w9WgXcQ", { kind: "new", title: " Romanos " });
    expect(none).toEqual({ video: "dQw4w9WgXcQ" });
    expect(existing).toEqual({ video: "dQw4w9WgXcQ", seriesId: SERIES_ID });
    expect(created).toEqual({ video: "dQw4w9WgXcQ", newSeriesTitle: "Romanos" });
    for (const body of [none, existing, created]) {
      expect(createSermonBody.safeParse(body).success).toBe(true);
    }
  });
});
