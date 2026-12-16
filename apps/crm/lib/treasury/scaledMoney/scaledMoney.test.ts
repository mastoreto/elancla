import { describe, expect, test } from "bun:test";
import { fromScaled, toScaled } from "./scaledMoney";

describe("scaledMoney", () => {
  test("reads a decimal string in ten-thousandths", () => {
    expect(toScaled("1500.5000")).toBe(15_005_000n);
    expect(toScaled("3")).toBe(30_000n);
    expect(toScaled("-0.0001")).toBe(-1n);
    expect(toScaled("1.5")).toBe(15_000n);
  });

  test("writes it back with four decimals and the sign", () => {
    expect(fromScaled(15_005_000n)).toBe("1500.5000");
    expect(fromScaled(-1n)).toBe("-0.0001");
    expect(fromScaled(0n)).toBe("0.0000");
  });

  test("round-trips a large amount without loss", () => {
    expect(fromScaled(toScaled("999999999999999.9999"))).toBe("999999999999999.9999");
  });
});
