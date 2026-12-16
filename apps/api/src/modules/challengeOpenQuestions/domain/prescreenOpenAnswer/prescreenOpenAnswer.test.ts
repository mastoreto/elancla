import { describe, expect, test } from "bun:test";
import { prescreenOpenAnswer } from "./prescreenOpenAnswer";

describe("prescreenOpenAnswer", () => {
  test("a blank or missing answer is not worth grading", () => {
    expect(prescreenOpenAnswer(null)).toEqual({
      worthGrading: false,
      reason: "blank",
    });
    expect(prescreenOpenAnswer("   \n ")).toEqual({
      worthGrading: false,
      reason: "blank",
    });
  });

  test("a very short answer is not worth grading", () => {
    expect(prescreenOpenAnswer("no sé")).toEqual({
      worthGrading: false,
      reason: "too_short",
    });
    expect(prescreenOpenAnswer("Dios nos ama")).toEqual({
      worthGrading: false,
      reason: "too_short",
    });
  });

  test("noise is not worth grading", () => {
    expect(prescreenOpenAnswer("aaaa aaaa aaaa aaaa")).toEqual({
      worthGrading: false,
      reason: "noise",
    });
  });

  test("a real attempt is graded, with the spaces tidied", () => {
    expect(
      prescreenOpenAnswer("  Dios  nos eligió   en Cristo\npara ser santos "),
    ).toEqual({
      worthGrading: true,
      text: "Dios nos eligió en Cristo para ser santos",
    });
  });
});
