import { describe, expect, test } from "bun:test";
import type { QuestionRequest } from "../../../domain";
import { buildBatchFile } from "./buildBatchFile";

const request = (customId: string, level: 1 | 2 | 3): QuestionRequest => ({
  customId,
  devotionalId: "01a26c8a-ca73-756c-a0b6-6f25fd1268ee",
  locale: "es",
  level,
  count: 25,
  passageReference: "Efesios 1",
  passageText: "1:1 Pablo",
  passageVersion: "Reina-Valera 1909",
  devotionalTitle: "T",
  devotionalText: "Texto",
  existingPrompts: [],
  guide: "",
});

describe("buildBatchFile", () => {
  const lines = buildBatchFile("gpt-6-luna", [
    request("a:L1", 1),
    request("a:L2", 2),
  ])
    .trimEnd()
    .split("\n")
    .map((line) => JSON.parse(line));

  test("has one JSON line per request in the Batch API format", () => {
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({
      custom_id: "a:L1",
      method: "POST",
      url: "/v1/responses",
    });
    expect(lines[1].custom_id).toBe("a:L2");
  });

  test("every body targets the same single model", () => {
    expect(new Set(lines.map((line) => line.body.model))).toEqual(
      new Set(["gpt-6-luna"]),
    );
    expect(lines[1].body.input).toContain("nivel 2");
  });
});
