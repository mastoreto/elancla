import { describe, expect, test } from "bun:test";
import {
  CHURCH_CODE_ALPHABET,
  CHURCH_CODE_LENGTH,
  churchCode,
} from "@ancla/contracts";
import { generateChurchCode } from "./churchCode";

describe("generateChurchCode", () => {
  test("has the right length and only unambiguous characters", () => {
    for (let index = 0; index < 200; index += 1) {
      const code = generateChurchCode();
      expect(code).toHaveLength(CHURCH_CODE_LENGTH);
      for (const character of code) {
        expect(CHURCH_CODE_ALPHABET).toContain(character);
      }
      expect(code).not.toMatch(/[01OI]/);
    }
  });

  test("uses the picker, so tests can pin it", () => {
    expect(generateChurchCode(() => 0)).toBe("AAAAAA");
  });

  test("a typed code is accepted whatever its case or spaces", () => {
    expect(churchCode.parse(" anCla7 ")).toBe("ANCLA7");
    expect(churchCode.safeParse("ANC0A7").success).toBe(false);
    expect(churchCode.safeParse("ANCLA").success).toBe(false);
  });
});
