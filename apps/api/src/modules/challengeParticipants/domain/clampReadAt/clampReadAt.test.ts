import { describe, expect, test } from "bun:test";
import { clampReadAt } from "./clampReadAt";

const PUBLISH = new Date("2027-01-05T06:00:00Z");
const NOW = new Date("2027-01-06T12:00:00Z");

describe("clampReadAt", () => {
  test("now when the device does not say", () => {
    expect(clampReadAt(undefined, PUBLISH, NOW)).toEqual(NOW);
  });

  test("keeps a time between the publication and now", () => {
    expect(
      clampReadAt("2027-01-05T20:00:00Z", PUBLISH, NOW).toISOString(),
    ).toBe("2027-01-05T20:00:00.000Z");
  });

  test("never before the publication nor in the future", () => {
    expect(clampReadAt("2026-12-01T00:00:00Z", PUBLISH, NOW)).toEqual(PUBLISH);
    expect(clampReadAt("2027-02-01T00:00:00Z", PUBLISH, NOW)).toEqual(NOW);
  });
});
