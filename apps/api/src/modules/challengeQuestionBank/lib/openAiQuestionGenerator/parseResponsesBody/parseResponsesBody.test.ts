import { describe, expect, test } from "bun:test";
import { QuestionGenerationFailedError } from "../../../domain";
import { parseResponsesBody } from "./parseResponsesBody";

const QUESTION = {
  prompt: "¿Qué recibimos?",
  options: ["Redención", "Fama", "Oro"],
  correctIndex: 0,
  explanation: "Ef 1:7.",
};
/** The shape of a completed Responses API object: a reasoning item, then the message. */
const completed = (text: string) => ({
  id: "resp_1",
  object: "response",
  status: "completed",
  output: [
    { id: "rs_1", type: "reasoning", summary: [] },
    {
      id: "msg_1",
      type: "message",
      status: "completed",
      role: "assistant",
      content: [{ type: "output_text", text, annotations: [] }],
    },
  ],
});

describe("parseResponsesBody", () => {
  test("reads the questions the model wrote, skipping non-message items", () => {
    const questions = parseResponsesBody(
      completed(JSON.stringify({ questions: [QUESTION] })),
    );
    expect(questions).toEqual([QUESTION]);
  });

  test("a refusal is an error with its reason", () => {
    const body = {
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "refusal", refusal: "I cannot help" }],
        },
      ],
    };
    expect(() => parseResponsesBody(body)).toThrow(/I cannot help/);
  });

  test("a cut-off answer is an error", () => {
    const body = {
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output: [],
    };
    expect(() => parseResponsesBody(body)).toThrow(/max_output_tokens/);
  });

  test("text that is not the schema is an error", () => {
    expect(() => parseResponsesBody(completed("not json"))).toThrow(
      QuestionGenerationFailedError,
    );
    expect(() =>
      parseResponsesBody(completed(JSON.stringify({ other: [] }))),
    ).toThrow(QuestionGenerationFailedError);
  });

  test("an empty answer is an error", () => {
    expect(() =>
      parseResponsesBody({ status: "completed", output: [] }),
    ).toThrow(/answered nothing/);
  });
});
