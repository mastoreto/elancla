import { describe, expect, test } from "bun:test";
import type { QuestionRequest } from "../../../domain";
import { buildResponsesBody } from "./buildResponsesBody";

const request: QuestionRequest = {
  customId: "d:L1",
  devotionalId: "01a26c8a-ca73-756c-a0b6-6f25fd1268ee",
  locale: "es",
  level: 1,
  count: 25,
  passageReference: "Efesios 1:3-14",
  passageText: "1:3 Bendito",
  passageVersion: "Reina-Valera 1909",
  devotionalTitle: "Bendecidos",
  devotionalText: "Texto",
  existingPrompts: [],
  guide: "",
};

describe("buildResponsesBody", () => {
  const body = buildResponsesBody("gpt-6-luna", request);

  test("targets the model with the day's texts", () => {
    expect(body.model).toBe("gpt-6-luna");
    expect(body.input).toContain("Efesios 1:3-14");
    expect(body.instructions).toContain("Nivel 1, literal");
  });

  test("asks for a strict JSON schema in text.format (Responses API)", () => {
    expect(body.text.format).toMatchObject({
      type: "json_schema",
      name: "challenge_questions",
      strict: true,
    });
    const schema = body.text.format.schema as {
      additionalProperties: boolean;
      required: string[];
    };
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toEqual(["questions"]);
  });

  test("is plain JSON, so it can be a line of a batch file", () => {
    expect(JSON.parse(JSON.stringify(body))).toEqual(body);
  });
});
