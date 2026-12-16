import { describe, expect, test } from "bun:test";
import { toTreasurySettingsDto } from "./toTreasurySettingsDto";

describe("toTreasurySettingsDto", () => {
  test("answers the D-69 defaults with version 0 when nothing was saved", () => {
    expect(toTreasurySettingsDto(null)).toEqual({
      startDate: "2024-01-01",
      approvalQuorum: 3,
      retentionYears: 5,
      version: 0,
    });
  });

  test("writes the start date as a plain date, whatever the time zone", () => {
    const dto = toTreasurySettingsDto({
      id: "id",
      organizationId: "org",
      startDate: new Date("2024-03-01T00:00:00.000Z"),
      approvalQuorum: 4,
      retentionYears: 6,
      version: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    expect(dto).toEqual({
      startDate: "2024-03-01",
      approvalQuorum: 4,
      retentionYears: 6,
      version: 2,
    });
  });
});
