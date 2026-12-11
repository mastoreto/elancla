import { describe, expect, test } from "bun:test";
import { buildHourOptions } from "./hourOptions";

describe("buildHourOptions", () => {
  test("lists every hour up to the maximum", () => {
    const options = buildHourOptions(23);
    expect(options).toHaveLength(24);
    expect(options[6]).toEqual({ value: "6", label: "06:00" });
  });
});
