import { describe, expect, test } from "bun:test";
import { formatDuration } from "./formatDuration";

describe("formatDuration", () => {
  test("under an hour it is minutes and seconds", () => {
    expect(formatDuration(754)).toBe("12:34");
    expect(formatDuration(59)).toBe("0:59");
  });

  test("an hour or more adds the hours", () => {
    expect(formatDuration(3725)).toBe("1:02:05");
  });

  test("no duration is a dash", () => {
    expect(formatDuration(null)).toBe("—");
  });
});
