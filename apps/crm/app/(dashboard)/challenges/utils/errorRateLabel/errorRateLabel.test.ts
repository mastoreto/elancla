import { describe, expect, test } from "bun:test";
import { errorRateLabel } from "./errorRateLabel";

describe("errorRateLabel", () => {
  test("rounds to a whole percent", () => {
    expect(errorRateLabel(0.804)).toBe("80 %");
    expect(errorRateLabel(0)).toBe("0 %");
    expect(errorRateLabel(1)).toBe("100 %");
  });
});
