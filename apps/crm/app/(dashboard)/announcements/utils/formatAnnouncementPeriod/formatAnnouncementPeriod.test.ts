import { describe, expect, test } from "bun:test";
import { formatAnnouncementInstant, formatAnnouncementPeriod } from "./formatAnnouncementPeriod";

describe("formatAnnouncementInstant", () => {
  test("reads the instant on the wall clock of the zone, not of the machine", () => {
    // 12:00 UTC is 09:00 in Montevideo (UTC-3, no summer time) and 13:00 in Madrid in winter.
    expect(formatAnnouncementInstant("2026-12-04T12:00:00.000Z", "America/Montevideo")).toBe(
      "4 dic 2026, 09:00",
    );
    expect(formatAnnouncementInstant("2026-12-04T12:00:00.000Z", "Europe/Madrid")).toBe(
      "4 dic 2026, 13:00",
    );
  });

  test("the date can change with the zone", () => {
    expect(formatAnnouncementInstant("2026-12-31T02:00:00.000Z", "America/Montevideo")).toBe(
      "30 dic 2026, 23:00",
    );
  });
});

describe("formatAnnouncementPeriod", () => {
  test("joins both ends", () => {
    expect(
      formatAnnouncementPeriod(
        "2026-12-04T12:00:00.000Z",
        "2027-01-03T12:00:00.000Z",
        "America/Montevideo",
      ),
    ).toBe("4 dic 2026, 09:00 → 3 ene 2027, 09:00");
  });

  test("a draft with no dates says so", () => {
    expect(formatAnnouncementPeriod(null, null, "UTC")).toBe("Sin fechas");
  });
});
