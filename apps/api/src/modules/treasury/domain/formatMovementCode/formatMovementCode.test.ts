import { describe, expect, test } from "bun:test";
import { formatMovementCode } from "./formatMovementCode";

describe("formatMovementCode", () => {
  test("pads the number to six digits after the year", () => {
    expect(formatMovementCode(2026, 1)).toBe("MOV-2026-000001");
    expect(formatMovementCode(2026, 123)).toBe("MOV-2026-000123");
    expect(formatMovementCode(2027, 1234567)).toBe("MOV-2027-1234567");
  });
});
