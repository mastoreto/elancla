import { describe, expect, test } from "bun:test";
import { isReminderDue } from "./isReminderDue";

// 10:30 UTC is 07:30 in Montevideo (UTC-3).
const NOW = new Date("2027-01-05T10:30:00Z");
const base = {
  reminderHour: 7,
  timezone: "America/Montevideo",
  lastSentAt: null,
  now: NOW,
};

describe("isReminderDue", () => {
  test("due at the chosen hour in the person's time zone", () => {
    expect(isReminderDue(base)).toBe(true);
    expect(isReminderDue({ ...base, timezone: "UTC" })).toBe(false);
  });

  test("not at another hour", () => {
    expect(isReminderDue({ ...base, reminderHour: 8 })).toBe(false);
  });

  test("not twice the same day", () => {
    expect(
      isReminderDue({ ...base, lastSentAt: new Date("2027-01-05T10:00:00Z") }),
    ).toBe(false);
    expect(
      isReminderDue({ ...base, lastSentAt: new Date("2027-01-04T10:00:00Z") }),
    ).toBe(true);
  });
});
