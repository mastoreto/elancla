import { describe, expect, test } from "bun:test";
import {
  createFakeOpenAnswerAi,
  FAKE_GRADER_FAILURE_MARKER,
} from "../../../challengeOpenQuestions";
import type { StoredQuizQuestion } from "../../domain";
import { gradeOpenAnswers } from "./gradeOpenAnswers";

const choice: StoredQuizQuestion = {
  prompt: "mc",
  options: ["a", "b", "c"],
  correctIndex: 0,
};
const open: StoredQuizQuestion = {
  kind: "open",
  id: "open-1",
  level: 3,
  prompt: "¿Qué nos dio Dios en Cristo?",
  options: [],
  correctIndex: -1,
  reference: "Dios nos bendijo con toda bendición espiritual en Cristo",
};
const questions = [choice, open];
const ai = createFakeOpenAnswerAi();

describe("gradeOpenAnswers", () => {
  test("a quiz without a written answer asks nothing", async () => {
    expect(
      await gradeOpenAnswers({
        questions,
        openAnswers: [null, null],
        locale: "es",
        ai,
      }),
    ).toEqual([]);
    expect(
      await gradeOpenAnswers({
        questions,
        openAnswers: undefined,
        locale: "es",
        ai,
      }),
    ).toEqual([]);
  });

  test("an answer in the line of the reference is worth 20", async () => {
    const [graded] = await gradeOpenAnswers({
      questions,
      openAnswers: [
        null,
        "Dios nos bendijo con toda bendición espiritual en Cristo",
      ],
      locale: "es",
      ai,
    });
    expect(graded).toMatchObject({
      index: 1,
      questionId: "open-1",
      verdict: "ALIGNED",
      points: 20,
      model: ai.model,
    });
  });

  test("an answer about something else is worth 0 with a kind note", async () => {
    const [graded] = await gradeOpenAnswers({
      questions,
      openAnswers: [null, "Hoy fuimos a la playa con la familia"],
      locale: "es",
      ai,
    });
    expect(graded?.verdict).toBe("OFF");
    expect(graded?.points).toBe(0);
    expect(graded?.feedback).toBeTruthy();
  });

  test("a very short answer is 0 without calling the model", async () => {
    let calls = 0;
    const counting = {
      ...ai,
      grade: async (...args: Parameters<typeof ai.grade>) => {
        calls += 1;
        return ai.grade(...args);
      },
    };
    const [graded] = await gradeOpenAnswers({
      questions,
      openAnswers: [null, "no sé"],
      locale: "pt",
      ai: counting,
    });
    expect(calls).toBe(0);
    expect(graded).toMatchObject({ verdict: "OFF", points: 0, model: null });
    expect(graded?.feedback).toContain("curta");
  });

  test("a grader that fails leaves the answer waiting for the pastoral", async () => {
    const [graded] = await gradeOpenAnswers({
      questions,
      openAnswers: [
        null,
        `una respuesta larga y real ${FAKE_GRADER_FAILURE_MARKER}`,
      ],
      locale: "es",
      ai,
    });
    expect(graded).toMatchObject({ verdict: null, points: 0, feedback: null });
  });

  test("without any AI set up, the answer waits for the pastoral", async () => {
    const [graded] = await gradeOpenAnswers({
      questions,
      openAnswers: [null, "una respuesta suficientemente larga y real"],
      locale: "es",
      ai: null,
    });
    expect(graded?.verdict).toBeNull();
  });
});
