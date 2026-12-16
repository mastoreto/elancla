import { describe, expect, test } from "bun:test";
import {
  createOpenAiOpenAnswerAi,
  type OpenAiResponse,
  type OpenAiResponsesPort,
  readOutputJson,
} from "./openAiOpenAnswerAi";

const messageWith = (text: string): OpenAiResponse => ({
  status: "completed",
  output: [{ type: "message", content: [{ type: "output_text", text }] }],
});

const portAnswering = (response: OpenAiResponse) => {
  const calls: unknown[] = [];
  const port: OpenAiResponsesPort = {
    async createResponse(body) {
      calls.push(body);
      return response;
    },
  };
  return { port, calls };
};

const request = {
  locale: "es",
  prompt: "¿Qué nos dio Dios?",
  reference: "Toda bendición",
  answer: "Nos bendijo con todo",
};

describe("readOutputJson", () => {
  test("reads the JSON of the output text", () => {
    expect(readOutputJson(messageWith('{"a":1}'))).toEqual({ a: 1 });
  });

  test("fails on a refusal, a cut-off answer or text that is not JSON", () => {
    expect(() =>
      readOutputJson({
        output: [
          { type: "message", content: [{ type: "refusal", refusal: "no" }] },
        ],
      }),
    ).toThrow("refused");
    expect(() => readOutputJson({ status: "incomplete" })).toThrow("cut off");
    expect(() => readOutputJson(messageWith("not json"))).toThrow(
      "expected JSON",
    );
  });
});

describe("createOpenAiOpenAnswerAi", () => {
  test("grades with structured output and the model it was given", async () => {
    const { port, calls } = portAnswering(
      messageWith('{"verdict":"PARTIAL","feedback":"Vas bien (Ef 1:3)."}'),
    );
    const ai = createOpenAiOpenAnswerAi(port, "gpt-test");
    expect(await ai.grade(request)).toEqual({
      verdict: "PARTIAL",
      feedback: "Vas bien (Ef 1:3).",
    });
    const body = calls[0] as {
      model: string;
      text: { format: { strict: boolean } };
    };
    expect(body.model).toBe("gpt-test");
    expect(body.text.format.strict).toBe(true);
  });

  test("an invalid grade is an error: the answer goes to the pastoral", async () => {
    const { port } = portAnswering(
      messageWith('{"verdict":"GREAT","feedback":"x"}'),
    );
    await expect(
      createOpenAiOpenAnswerAi(port, "m").grade(request),
    ).rejects.toThrow();
  });

  test("proposes the valid questions only", async () => {
    const { port } = portAnswering(
      messageWith(
        '{"questions":[{"prompt":"¿Q?","reference":"R"},{"prompt":"","reference":"R"}]}',
      ),
    );
    const proposals = await createOpenAiOpenAnswerAi(port, "m").propose({
      locale: "es",
      count: 2,
      passageReference: "Efesios 1",
      passageText: "1:1 x",
      devotionalTitle: "t",
      devotionalText: "x",
      existingPrompts: [],
      guide: "",
    });
    expect(proposals).toEqual([{ prompt: "¿Q?", reference: "R" }]);
  });
});
