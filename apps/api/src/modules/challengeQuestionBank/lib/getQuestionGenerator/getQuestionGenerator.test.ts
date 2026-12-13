import { describe, expect, test } from "bun:test";
import { QuestionGeneratorNotConfiguredError } from "../../domain";
import { FAKE_QUESTION_MODEL } from "../fakeQuestionGenerator";
import { getQuestionGenerator } from "./getQuestionGenerator";

describe("getQuestionGenerator", () => {
  test("QUESTION_GENERATOR=fake gives the fake one, with no key", () => {
    const generator = getQuestionGenerator({
      QUESTION_GENERATOR: "fake",
      OPENAI_API_KEY: "",
      OPENAI_QUESTION_MODEL: "gpt-6-luna",
    });
    expect(generator.model).toBe(FAKE_QUESTION_MODEL);
  });

  test("OpenAI without a key is a typed, readable error", () => {
    expect(() =>
      getQuestionGenerator({
        QUESTION_GENERATOR: "openai",
        OPENAI_API_KEY: "",
        OPENAI_QUESTION_MODEL: "gpt-6-luna",
      }),
    ).toThrow(QuestionGeneratorNotConfiguredError);
  });

  test("OpenAI with a key uses the configured model, without calling the network", () => {
    const generator = getQuestionGenerator({
      QUESTION_GENERATOR: "openai",
      OPENAI_API_KEY: "sk-test-not-real",
      OPENAI_QUESTION_MODEL: "gpt-6-luna",
    });
    expect(generator.model).toBe("gpt-6-luna");
  });
});
