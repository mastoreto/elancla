import { describe, expect, test } from "bun:test";
import {
  createFakeOpenAnswerAi,
  FAKE_GRADER_FAILURE_MARKER,
} from "./fakeOpenAnswerAi";

const reference =
  "Dios nos bendijo con toda bendición espiritual en Cristo antes de la fundación";

describe("createFakeOpenAnswerAi", () => {
  const ai = createFakeOpenAnswerAi();
  const base = { locale: "es", prompt: "¿Qué nos dio Dios?", reference };

  test("an answer that uses the reference's ideas is aligned", async () => {
    const grade = await ai.grade({
      ...base,
      answer: "Dios nos bendijo con toda bendición espiritual en Cristo",
    });
    expect(grade.verdict).toBe("ALIGNED");
  });

  test("an answer about something else is off", async () => {
    const grade = await ai.grade({
      ...base,
      answer: "Hoy hace calor en la playa y fuimos",
    });
    expect(grade.verdict).toBe("OFF");
  });

  test("answers in the language of the participant", async () => {
    const grade = await ai.grade({
      ...base,
      locale: "en",
      answer: "nothing related at all here",
    });
    expect(grade.feedback).toContain("passage");
  });

  test("fails on demand, for the pending-review path", async () => {
    await expect(
      ai.grade({ ...base, answer: `algo ${FAKE_GRADER_FAILURE_MARKER}` }),
    ).rejects.toThrow();
  });

  test("proposes the number of questions asked, without repeating the existing ones", async () => {
    const request = {
      locale: "es",
      count: 2,
      passageReference: "Efesios 1:3-14",
      passageText: "1:3 Bendito sea Dios",
      devotionalTitle: "t",
      devotionalText: "x",
      existingPrompts: [
        "Pregunta abierta 1: ¿qué dice Efesios 1:3-14 y cómo lo vives?",
      ],
      guide: "",
    };
    const proposals = await ai.propose(request);
    expect(proposals).toHaveLength(2);
    expect(proposals.map((proposal) => proposal.prompt)).not.toContain(
      request.existingPrompts[0],
    );
  });
});
