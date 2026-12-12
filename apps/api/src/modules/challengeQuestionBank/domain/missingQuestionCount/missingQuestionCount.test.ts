import { describe, expect, test } from "bun:test";
import { missingQuestionCount } from "./missingQuestionCount";

describe("missingQuestionCount", () => {
  test("a level without questions needs the whole target", () => {
    expect(missingQuestionCount(0, 0)).toBe(25);
  });

  test("completes what is missing", () => {
    expect(missingQuestionCount(5, 12)).toBe(8);
  });

  test("never asks for a negative amount", () => {
    expect(missingQuestionCount(10, 20)).toBe(0);
  });
});
