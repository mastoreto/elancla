import { describe, expect, test } from "bun:test";
import { describeProviderError } from "./describeProviderError";

describe("describeProviderError", () => {
  test("explains the statuses the pastoral can act on, without the raw message", () => {
    const rejected = Object.assign(new Error("Incorrect API key sk-...abcd"), {
      status: 401,
    });
    expect(describeProviderError(rejected)).toBe(
      "OpenAI rejected the API key; check OPENAI_API_KEY",
    );
    expect(describeProviderError({ status: 429 })).toMatch(/quota/);
    expect(describeProviderError({ status: 503 })).toMatch(/not available/);
    expect(describeProviderError({ status: 400 })).toMatch(/status 400/);
  });

  test("falls back to a short message", () => {
    expect(describeProviderError(new Error("boom"))).toBe("boom");
    expect(describeProviderError("x".repeat(500))).toHaveLength(200);
  });
});
