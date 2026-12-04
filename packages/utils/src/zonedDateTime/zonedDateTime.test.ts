import { describe, expect, test } from "bun:test";
import { isoToZonedLocal, zonedLocalToIso } from "./zonedDateTime";

const MONTEVIDEO = "America/Montevideo";
const MADRID = "Europe/Madrid";

describe("zonedLocalToIso", () => {
  test("a zone with no daylight saving is a fixed offset", () => {
    expect(zonedLocalToIso("2026-12-01T00:00", MONTEVIDEO)).toBe(
      "2026-12-01T03:00:00.000Z",
    );
    expect(zonedLocalToIso("2026-07-01T00:00", MONTEVIDEO)).toBe(
      "2026-07-01T03:00:00.000Z",
    );
  });

  test("a zone with daylight saving uses the offset of that date", () => {
    expect(zonedLocalToIso("2026-01-15T10:00", MADRID)).toBe(
      "2026-01-15T09:00:00.000Z",
    );
    expect(zonedLocalToIso("2026-07-15T10:00", MADRID)).toBe(
      "2026-07-15T08:00:00.000Z",
    );
  });

  test("a time that never happens (clocks go forward) lands after the gap", () => {
    // 2026-03-29 02:00 -> 03:00 in Madrid: 02:30 does not exist.
    const iso = zonedLocalToIso("2026-03-29T02:30", MADRID);
    expect(iso).toBe("2026-03-29T01:30:00.000Z");
    expect(isoToZonedLocal(iso, MADRID)).toBe("2026-03-29T03:30");
  });

  test("a time that happens twice (clocks go back) is the earlier instant", () => {
    // 2026-10-25 03:00 -> 02:00 in Madrid: 02:30 happens at 00:30Z and at 01:30Z.
    expect(zonedLocalToIso("2026-10-25T02:30", MADRID)).toBe(
      "2026-10-25T00:30:00.000Z",
    );
  });

  test("the day of the change is fine either side of it", () => {
    expect(zonedLocalToIso("2026-03-29T01:59", MADRID)).toBe(
      "2026-03-29T00:59:00.000Z",
    );
    expect(zonedLocalToIso("2026-03-29T03:00", MADRID)).toBe(
      "2026-03-29T01:00:00.000Z",
    );
  });

  test("midnight stays midnight (no 24:00)", () => {
    expect(isoToZonedLocal("2026-12-01T03:00:00.000Z", MONTEVIDEO)).toBe(
      "2026-12-01T00:00",
    );
  });

  test.each([
    "2026-02-30T10:00",
    "2026-13-01T10:00",
    "2026-12-01 10:00",
    "x",
  ])("rejects the local value %s", (value) => {
    expect(() => zonedLocalToIso(value, MONTEVIDEO)).toThrow(RangeError);
  });

  test("rejects a zone that does not exist", () => {
    expect(() => zonedLocalToIso("2026-12-01T10:00", "Mars/Olympus")).toThrow(
      RangeError,
    );
  });
});

describe("isoToZonedLocal", () => {
  test("reads an instant in the zone, with or without offset in the input", () => {
    expect(isoToZonedLocal("2026-07-15T08:00:00.000Z", MADRID)).toBe(
      "2026-07-15T10:00",
    );
    expect(isoToZonedLocal("2026-07-15T10:00:00+02:00", MADRID)).toBe(
      "2026-07-15T10:00",
    );
  });

  test("goes back and forth around the changes of time", () => {
    for (const local of [
      "2026-03-28T23:30",
      "2026-03-29T03:30",
      "2026-10-25T01:59",
      "2026-10-25T03:00",
    ]) {
      expect(isoToZonedLocal(zonedLocalToIso(local, MADRID), MADRID)).toBe(
        local,
      );
    }
  });

  test("rejects an invalid instant", () => {
    expect(() => isoToZonedLocal("nope", MADRID)).toThrow(RangeError);
  });
});
