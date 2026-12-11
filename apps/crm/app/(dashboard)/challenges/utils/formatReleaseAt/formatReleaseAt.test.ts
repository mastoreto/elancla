import { describe, expect, test } from "bun:test";
import { formatReleaseAt } from "./formatReleaseAt";

describe("formatReleaseAt", () => {
  test("shows a dash when there is no release moment", () => {
    expect(formatReleaseAt(null, "America/Montevideo")).toBe("—");
  });

  test("reads the moment on the church's clock", () => {
    // 09:00 UTC is 06:00 in Montevideo (UTC-3).
    expect(formatReleaseAt("2027-01-10T09:00:00Z", "America/Montevideo")).toContain("6:00");
  });
});
