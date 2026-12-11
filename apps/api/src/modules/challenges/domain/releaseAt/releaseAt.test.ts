import { describe, expect, test } from "bun:test";
import { releaseAt } from "./releaseAt";

const MONTEVIDEO = "America/Montevideo"; // UTC-3, no daylight saving
const startsOn = new Date("2027-01-13T00:00:00.000Z");

describe("releaseAt", () => {
  test("DAILY releases day N on startsOn + N - 1 at the release hour of the church", () => {
    const edition = { startsOn, releaseMode: "DAILY", releaseHour: 6 } as const;
    expect(releaseAt(edition, 1, MONTEVIDEO).toISOString()).toBe(
      "2027-01-13T09:00:00.000Z",
    );
    expect(releaseAt(edition, 5, MONTEVIDEO).toISOString()).toBe(
      "2027-01-17T09:00:00.000Z",
    );
  });

  test("ALL_AT_START releases every day on startsOn", () => {
    const edition = {
      startsOn,
      releaseMode: "ALL_AT_START",
      releaseHour: 0,
    } as const;
    expect(releaseAt(edition, 1, MONTEVIDEO).toISOString()).toBe(
      "2027-01-13T03:00:00.000Z",
    );
    expect(releaseAt(edition, 31, MONTEVIDEO).toISOString()).toBe(
      "2027-01-13T03:00:00.000Z",
    );
  });

  test("follows the offset of the time zone, daylight saving included", () => {
    const edition = {
      startsOn: new Date("2027-07-01T00:00:00.000Z"),
      releaseMode: "ALL_AT_START",
      releaseHour: 6,
    } as const;
    expect(releaseAt(edition, 1, "UTC").toISOString()).toBe(
      "2027-07-01T06:00:00.000Z",
    );
    // New York is on summer time (UTC-4) in July and on UTC-5 in January.
    expect(releaseAt(edition, 1, "America/New_York").toISOString()).toBe(
      "2027-07-01T10:00:00.000Z",
    );
    expect(
      releaseAt({ ...edition, startsOn }, 1, "America/New_York").toISOString(),
    ).toBe("2027-01-13T11:00:00.000Z");
  });

  test("crosses a daylight-saving change between days", () => {
    const edition = {
      startsOn: new Date("2027-03-13T00:00:00.000Z"),
      releaseMode: "DAILY",
      releaseHour: 6,
    } as const;
    // US clocks jump on 2027-03-14: 06:00 is UTC-5 on the 13th and UTC-4 on the 14th.
    expect(releaseAt(edition, 1, "America/New_York").toISOString()).toBe(
      "2027-03-13T11:00:00.000Z",
    );
    expect(releaseAt(edition, 2, "America/New_York").toISOString()).toBe(
      "2027-03-14T10:00:00.000Z",
    );
  });
});
