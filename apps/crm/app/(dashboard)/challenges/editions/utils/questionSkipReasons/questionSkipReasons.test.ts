import { describe, expect, test } from "bun:test";
import type { SkippedQuestionDayDto } from "@ancla/contracts";
import { daysNeedingAttention, skipReasonLabel } from "./questionSkipReasons";

const day = (reason: SkippedQuestionDayDto["reason"]): SkippedQuestionDayDto => ({
  devotionalId: crypto.randomUUID(),
  day: 1,
  title: "T",
  reason,
});

describe("questionSkipReasons", () => {
  test("names every reason", () => {
    expect(skipReasonLabel("no_text")).toBe("Sin texto de devocional");
    expect(skipReasonLabel("in_progress")).toContain("lote");
  });

  test("only missing text needs attention", () => {
    const needing = daysNeedingAttention([
      day("no_text"),
      day("already_full"),
      day("no_passage_text"),
      day("in_progress"),
    ]);
    expect(needing.map((item) => item.reason)).toEqual(["no_text", "no_passage_text"]);
  });
});
