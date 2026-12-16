import { describe, expect, test } from "bun:test";
import { QuestionGeneratorNotConfiguredError } from "../../../challengeQuestionBank";
import { FAKE_OPEN_ANSWER_MODEL } from "../fakeOpenAnswerAi";
import { getOpenAnswerAi } from "./getOpenAnswerAi";

describe("getOpenAnswerAi", () => {
  test("the fake one when the server is set to fake", () => {
    const ai = getOpenAnswerAi({
      QUESTION_GENERATOR: "fake",
      OPENAI_API_KEY: undefined,
      OPENAI_QUESTION_MODEL: "gpt-x",
    });
    expect(ai.model).toBe(FAKE_OPEN_ANSWER_MODEL);
  });

  test("without a key and not fake, it says it is not set up", () => {
    expect(() =>
      getOpenAnswerAi({
        QUESTION_GENERATOR: "openai",
        OPENAI_API_KEY: undefined,
        OPENAI_QUESTION_MODEL: "gpt-x",
      }),
    ).toThrow(QuestionGeneratorNotConfiguredError);
  });

  test("OpenAI with the configured model when there is a key", () => {
    const ai = getOpenAnswerAi({
      QUESTION_GENERATOR: "openai",
      OPENAI_API_KEY: "sk-test",
      OPENAI_QUESTION_MODEL: "gpt-x",
    });
    expect(ai.model).toBe("gpt-x");
  });
});
