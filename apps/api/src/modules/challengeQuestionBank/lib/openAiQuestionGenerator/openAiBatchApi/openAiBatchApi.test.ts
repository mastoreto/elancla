import { describe, expect, test } from "bun:test";
import { createOpenAiBatchApi } from "./openAiBatchApi";

type Sdk = Parameters<typeof createOpenAiBatchApi>[0];

function fakeSdk() {
  const calls: { name: string; args: unknown }[] = [];
  const sdk = {
    responses: {
      create: async (args: unknown) => {
        calls.push({ name: "responses.create", args });
        return { status: "completed", output: [] };
      },
    },
    files: {
      create: async (args: { file: File; purpose: string }) => {
        calls.push({ name: "files.create", args: { purpose: args.purpose } });
        return { id: "file-in" };
      },
      content: async (id: string) => {
        calls.push({ name: "files.content", args: id });
        return { text: async () => "line\n" };
      },
    },
    batches: {
      create: async (args: unknown) => {
        calls.push({ name: "batches.create", args });
        return { id: "batch_1" };
      },
      retrieve: async (id: string) => {
        calls.push({ name: "batches.retrieve", args: id });
        return {
          id,
          status: "completed",
          output_file_id: "file-out",
          error_file_id: undefined,
        };
      },
    },
  };
  return { sdk: sdk as unknown as Sdk, calls };
}

describe("createOpenAiBatchApi", () => {
  test("uploads the input with purpose batch and creates a 24h batch on /v1/responses", async () => {
    const { sdk, calls } = fakeSdk();
    const api = createOpenAiBatchApi(sdk);
    const fileId = await api.uploadBatchInput('{"custom_id":"a"}\n');
    expect(await api.createBatch(fileId)).toBe("batch_1");
    expect(calls).toEqual([
      { name: "files.create", args: { purpose: "batch" } },
      {
        name: "batches.create",
        args: {
          input_file_id: "file-in",
          endpoint: "/v1/responses",
          completion_window: "24h",
        },
      },
    ]);
  });

  test("maps a retrieved batch to the port and reads files as text", async () => {
    const { sdk } = fakeSdk();
    const api = createOpenAiBatchApi(sdk);
    expect(await api.retrieveBatch("batch_1")).toEqual({
      status: "completed",
      outputFileId: "file-out",
      errorFileId: null,
      failure: null,
    });
    expect(await api.readFile("file-out")).toBe("line\n");
  });
});
