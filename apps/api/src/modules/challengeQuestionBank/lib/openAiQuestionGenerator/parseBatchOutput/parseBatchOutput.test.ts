import { describe, expect, test } from "bun:test";
import { parseBatchOutput } from "./parseBatchOutput";

const QUESTION = {
  prompt: "¿Qué recibimos?",
  options: ["Redención", "Fama", "Oro"],
  correctIndex: 0,
  explanation: "Ef 1:7.",
};
/** A recorded-shape output line (Batch API docs): id, custom_id, response{status_code, request_id, body}, error. */
const outputLine = (
  customId: string,
  text: string,
  statusCode = 200,
  usage?: unknown,
) =>
  JSON.stringify({
    id: `batch_req_${customId}`,
    custom_id: customId,
    response: {
      status_code: statusCode,
      request_id: "req_1",
      body: {
        id: "resp_1",
        object: "response",
        status: "completed",
        ...(usage ? { usage } : {}),
        output: [
          {
            id: "msg_1",
            type: "message",
            role: "assistant",
            content: [{ type: "output_text", text, annotations: [] }],
          },
        ],
      },
    },
    error: null,
  });
const requests = [
  { customId: "a:L1", count: 25 },
  { customId: "a:L2", count: 25 },
  { customId: "a:L3", count: 25 },
];

describe("parseBatchOutput", () => {
  test("matches lines by custom_id whatever their order", () => {
    const output = [
      outputLine("a:L2", JSON.stringify({ questions: [QUESTION] })),
      outputLine("a:L1", JSON.stringify({ questions: [] })),
    ].join("\n");
    const answers = parseBatchOutput(output, "", requests.slice(0, 2));
    expect(answers.map((answer) => answer.customId)).toEqual(["a:L1", "a:L2"]);
    expect(answers[1]?.questions).toEqual([QUESTION]);
  });

  test("carries the tokens a request used, when the provider reports them", () => {
    const output = [
      outputLine("a:L1", JSON.stringify({ questions: [] }), 200, {
        input_tokens: 5200,
        output_tokens: 9100,
        total_tokens: 14300,
      }),
      outputLine("a:L2", JSON.stringify({ questions: [] })),
    ].join("\n");
    const [first, second] = parseBatchOutput(output, "", requests.slice(0, 2));
    expect(first?.usage).toEqual({ inputTokens: 5200, outputTokens: 9100 });
    expect(second?.usage).toBeUndefined();
  });

  test("a line the model could not answer fails only its own request", () => {
    const output = [
      outputLine("a:L1", "not json"),
      outputLine("a:L2", JSON.stringify({ questions: [QUESTION] })),
    ].join("\n");
    const [first, second] = parseBatchOutput(output, "", requests.slice(0, 2));
    expect(first?.error).toMatch(/not the expected JSON/);
    expect(second?.error).toBeNull();
  });

  test("reads the error file and flags requests found nowhere", () => {
    const errors = JSON.stringify({
      id: "batch_req_x",
      custom_id: "a:L3",
      response: null,
      error: { code: "invalid_request", message: "bad request" },
    });
    const output = outputLine(
      "a:L1",
      JSON.stringify({ questions: [QUESTION] }),
    );
    const answers = parseBatchOutput(output, errors, requests);
    expect(answers[2]).toEqual({
      customId: "a:L3",
      questions: null,
      error: "bad request",
    });
    expect(answers[1]?.error).toMatch(/no answer/);
  });

  test("an HTTP error status in a line is a failure", () => {
    const line = JSON.stringify({
      custom_id: "a:L1",
      response: { status_code: 429, request_id: "r", body: {} },
      error: null,
    });
    expect(parseBatchOutput(line, "", requests.slice(0, 1))[0]?.error).toMatch(
      /429/,
    );
  });
});
