import { describe, expect, test } from "bun:test";
import { QUIZ_FLAG_REASONS } from "@ancla/contracts";
import { flagReasonLabel } from "./flagReasonLabel";

describe("flagReasonLabel", () => {
  test("every reason the server can give has its own text", () => {
    const labels = QUIZ_FLAG_REASONS.map(flagReasonLabel);
    expect(new Set(labels).size).toBe(QUIZ_FLAG_REASONS.length);
    expect(labels.every((label) => label.length > 0)).toBe(true);
  });
});
