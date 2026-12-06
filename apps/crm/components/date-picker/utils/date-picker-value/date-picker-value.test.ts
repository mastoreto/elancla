import { describe, expect, test } from "bun:test";
import {
  DEFAULT_TIME,
  formatDisplayValue,
  joinValue,
  parseDateValue,
  splitValue,
} from "./date-picker-value";

describe("date picker values", () => {
  test("parses only real calendar dates", () => {
    expect(parseDateValue("2026-12-06")?.getDate()).toBe(6);
    expect(parseDateValue("2026-02-30")).toBeUndefined();
    expect(parseDateValue("")).toBeUndefined();
  });

  test("splits each mode and drops seconds or garbage", () => {
    expect(splitValue("2026-12-06T19:30:00", "datetime")).toEqual({
      date: "2026-12-06",
      time: "19:30",
    });
    expect(splitValue("2026-12-06", "date")).toEqual({ date: "2026-12-06", time: "" });
    expect(splitValue("25:00", "time")).toEqual({ date: "", time: "" });
    expect(splitValue("nope", "date")).toEqual({ date: "", time: "" });
  });

  test("joins datetime parts, filling the missing half", () => {
    const today = new Date(2026, 11, 6);
    expect(joinValue({ date: "2026-03-15", time: "" }, "datetime", today)).toBe(
      `2026-03-15T${DEFAULT_TIME}`,
    );
    expect(joinValue({ date: "", time: "08:15" }, "datetime", today)).toBe("2026-12-06T08:15");
    expect(joinValue({ date: "", time: "" }, "datetime", today)).toBe("");
    expect(joinValue({ date: "2026-03-15", time: "08:15" }, "date", today)).toBe("2026-03-15");
  });

  test("round-trips a value through split and join", () => {
    const value = "2026-12-06T19:30";
    expect(joinValue(splitValue(value, "datetime"), "datetime")).toBe(value);
  });

  test("formats the trigger label in Spanish", () => {
    expect(formatDisplayValue("2026-12-06", "date")).toBe("6 dic 2026");
    expect(formatDisplayValue("2026-12-06T19:30", "datetime")).toBe("6 dic 2026, 19:30");
    expect(formatDisplayValue("07:05", "time")).toBe("07:05");
    expect(formatDisplayValue("", "date")).toBeNull();
  });
});
