import { describe, expect, test } from "bun:test";
import { challengeQuestionContent } from "@ancla/contracts";
import type { QuestionRequest } from "../../domain";
import { createFakeQuestionGenerator } from "./fakeQuestionGenerator";

const DEVOTIONAL_ID = "01a26c8a-ca73-756c-a0b6-6f25fd1268ee";
const request: QuestionRequest = {
  customId: `${DEVOTIONAL_ID}:L2`,
  devotionalId: "01a26c8a-ca73-756c-a0b6-6f25fd1268ee",
  locale: "es",
  level: 2,
  count: 5,
  passageReference: "Efesios 1",
  passageText: "1:1 Pablo, apóstol",
  passageVersion: "Reina-Valera 1909",
  devotionalTitle: "T",
  devotionalText: "Texto",
  existingPrompts: [],
  guide: "",
};

describe("createFakeQuestionGenerator", () => {
  const generator = createFakeQuestionGenerator();

  test("writes valid questions, the same ones every time", async () => {
    const first = await generator.generateLevel(request);
    expect(first).toHaveLength(5);
    for (const question of first) {
      expect(challengeQuestionContent.safeParse(question).success).toBe(true);
    }
    expect(await generator.generateLevel(request)).toEqual(first);
  });

  test("never repeats a prompt the bank already has", async () => {
    const first = await generator.generateLevel(request);
    const more = await generator.generateLevel({
      ...request,
      existingPrompts: first.map(
        (question) => (question as { prompt: string }).prompt,
      ),
    });
    const prompts = new Set(
      [...first, ...more].map(
        (question) => (question as { prompt: string }).prompt,
      ),
    );
    expect(prompts.size).toBe(10);
  });

  test("a batch completes at once and answers every request by its id", async () => {
    const batchId = await generator.submitBatch([request]);
    expect(batchId).toStartWith("fake_batch_");
    expect(await generator.pollBatch(batchId)).toEqual({ status: "completed" });
    const answers = await generator.collectBatch(batchId, [
      { customId: request.customId, count: 3 },
      { customId: "nonsense", count: 3 },
    ]);
    expect(answers[0]?.questions).toHaveLength(3);
    expect(answers[1]?.error).toBe("unknown request id");
  });
});
