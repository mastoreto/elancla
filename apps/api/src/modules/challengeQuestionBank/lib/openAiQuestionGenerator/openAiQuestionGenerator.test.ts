import { describe, expect, test } from "bun:test";
import {
  QuestionGenerationFailedError,
  type QuestionRequest,
} from "../../domain";
import type { OpenAiApi, ProviderBatch } from "./openAiBatchApi";
import { createOpenAiQuestionGenerator } from "./openAiQuestionGenerator";

const request: QuestionRequest = {
  customId: "d:L1",
  devotionalId: "01a26c8a-ca73-756c-a0b6-6f25fd1268ee",
  locale: "es",
  level: 1,
  count: 2,
  passageReference: "Efesios 1",
  passageText: "1:1 Pablo",
  passageVersion: "Reina-Valera 1909",
  devotionalTitle: "T",
  devotionalText: "Texto",
  existingPrompts: [],
  guide: "",
};
const QUESTION = {
  prompt: "¿Quién escribe?",
  options: ["Pablo", "Pedro", "Juan"],
  correctIndex: 0,
  explanation: "Ef 1:1.",
};
const message = (text: string) => ({
  status: "completed",
  output: [{ type: "message", content: [{ type: "output_text", text }] }],
});

function fakeApi(overrides: Partial<OpenAiApi> = {}) {
  const sent: unknown[] = [];
  const api: OpenAiApi = {
    createResponse: async (body) => {
      sent.push(body);
      return message(JSON.stringify({ questions: [QUESTION] }));
    },
    uploadBatchInput: async (jsonl) => {
      sent.push(jsonl);
      return "file-in";
    },
    createBatch: async () => "batch_1",
    retrieveBatch: async (): Promise<ProviderBatch> => ({
      status: "completed",
      outputFileId: "file-out",
      errorFileId: null,
      failure: null,
    }),
    readFile: async () =>
      JSON.stringify({
        custom_id: "d:L1",
        response: {
          status_code: 200,
          body: message(JSON.stringify({ questions: [QUESTION] })),
        },
        error: null,
      }),
    ...overrides,
  };
  return { api, sent };
}

describe("createOpenAiQuestionGenerator", () => {
  test("generateLevel sends the structured-output request and returns the raw questions", async () => {
    const { api, sent } = fakeApi();
    const generator = createOpenAiQuestionGenerator(api, "gpt-6-luna");
    expect(await generator.generateLevel(request)).toEqual([QUESTION]);
    expect(sent[0]).toMatchObject({
      model: "gpt-6-luna",
      text: { format: { type: "json_schema", strict: true } },
    });
  });

  test("submitBatch uploads the JSONL and returns the batch id", async () => {
    const { api, sent } = fakeApi();
    const generator = createOpenAiQuestionGenerator(api, "gpt-6-luna");
    expect(await generator.submitBatch([request])).toBe("batch_1");
    expect(String(sent[0])).toContain('"custom_id":"d:L1"');
  });

  test("pollBatch maps the provider statuses", async () => {
    const poll = async (
      status: ProviderBatch["status"],
      outputFileId: string | null = null,
    ) => {
      const { api } = fakeApi({
        retrieveBatch: async () => ({
          status,
          outputFileId,
          errorFileId: null,
          failure: null,
        }),
      });
      return createOpenAiQuestionGenerator(api, "m").pollBatch("b");
    };
    expect((await poll("in_progress")).status).toBe("in_progress");
    expect((await poll("finalizing")).status).toBe("in_progress");
    expect((await poll("completed", "f")).status).toBe("completed");
    expect((await poll("expired", "f")).status).toBe("completed");
    expect((await poll("expired")).status).toBe("failed");
    expect((await poll("failed")).status).toBe("failed");
  });

  test("collectBatch reads the output file and flags the missing requests", async () => {
    const { api } = fakeApi();
    const generator = createOpenAiQuestionGenerator(api, "m");
    const answers = await generator.collectBatch("batch_1", [
      { customId: "d:L1", count: 2 },
      { customId: "d:L2", count: 2 },
    ]);
    expect(answers[0]?.questions).toEqual([QUESTION]);
    expect(answers[1]?.error).toMatch(/no answer/);
  });

  test("provider failures become a readable generation error", async () => {
    const { api } = fakeApi({
      createResponse: async () => {
        throw Object.assign(new Error("secret detail"), { status: 401 });
      },
    });
    const generator = createOpenAiQuestionGenerator(api, "m");
    const error = await generator
      .generateLevel(request)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(QuestionGenerationFailedError);
    expect((error as Error).message).toContain("OPENAI_API_KEY");
    expect((error as Error).message).not.toContain("secret detail");
  });
});
