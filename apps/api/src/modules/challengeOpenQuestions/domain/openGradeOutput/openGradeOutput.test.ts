import { describe, expect, test } from "bun:test";
import { parseOpenGrade, parseOpenProposals } from "./openGradeOutput";

describe("parseOpenGrade", () => {
  test("keeps a valid grade and trims the feedback", () => {
    expect(
      parseOpenGrade({
        verdict: "PARTIAL",
        feedback: "  Vas bien, mira Ef 1:4.  ",
      }),
    ).toEqual({
      verdict: "PARTIAL",
      feedback: "Vas bien, mira Ef 1:4.",
    });
  });

  test("clips a feedback that is too long", () => {
    const grade = parseOpenGrade({
      verdict: "ALIGNED",
      feedback: "a".repeat(900),
    });
    expect(grade?.feedback.length).toBe(400);
  });

  test("rejects an unknown verdict or a malformed answer", () => {
    expect(parseOpenGrade({ verdict: "GREAT", feedback: "x" })).toBeNull();
    expect(parseOpenGrade("ALIGNED")).toBeNull();
    expect(parseOpenGrade(null)).toBeNull();
  });
});

describe("parseOpenProposals", () => {
  test("drops the proposals that are empty or too long", () => {
    const proposals = parseOpenProposals({
      questions: [
        {
          prompt: "¿Qué nos dio Dios en Cristo?",
          reference: "Toda bendición espiritual (1:3).",
        },
        { prompt: "  ", reference: "x" },
        { prompt: "ok", reference: "r".repeat(5000) },
      ],
    });
    expect(proposals).toEqual([
      {
        prompt: "¿Qué nos dio Dios en Cristo?",
        reference: "Toda bendición espiritual (1:3).",
      },
    ]);
  });

  test("a malformed answer gives no proposals", () => {
    expect(parseOpenProposals({ questions: "no" })).toEqual([]);
  });
});
