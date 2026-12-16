import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { participantSessionDto, quizAttemptDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import {
  type ChallengeWorld,
  churchDay,
  createChallengeWorld,
} from "../../../test/support/challengeWorld";
import { createFixtures } from "../../../test/support/fixtures";
import { FAKE_GRADER_FAILURE_MARKER } from "../challengeOpenQuestions";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: ChallengeWorld;
const dayIds = new Map<number, string>();

const REFERENCE =
  "Dios nos escogió antes de la fundación del mundo para ser santos y sin mancha";
const OPEN_DAY = 5;
/** Days 3 and 4 raise a new participant to the hardest level; the open question lives on day 5 and up. */
const WARM_UP_DAYS = [3, 4];
const OPEN_DAYS = [5, 6, 7, 8, 9];

const site = (token?: string) => ({
  Authorization: `Bearer ${world.challengeKey}`,
  "X-Challenge-Client-Ip": fixtures.uniqueIp(),
  ...(token ? { "X-Participant-Token": token } : {}),
});
const participants = () => `/public/v1/${world.slug}/challenge/participants`;
const post = (token: string, path: string, body: unknown = {}) =>
  call("POST", `${participants()}${path}`, { headers: site(token), body });

async function newParticipant(): Promise<string> {
  const response = await call("POST", participants(), {
    headers: site(),
    body: { locale: "es", client: "web" },
  });
  return participantSessionDto.parse(await response.json()).token;
}

async function start(token: string, day: number, supportsOpen: boolean) {
  const response = await post(
    token,
    `/quiz/${day}/start`,
    supportsOpen ? { openQuestions: true } : {},
  );
  expect(response.status).toBe(200);
  const text = await response.text();
  const attempt = quizAttemptDto.parse(JSON.parse(text));
  if (attempt.status !== "open") throw new Error("The quiz should be open");
  return { attempt, text };
}

/** Plays two perfect quizzes: the participant is then at the hardest level. */
async function reachHardestLevel(token: string): Promise<void> {
  for (const day of WARM_UP_DAYS) {
    const { attempt } = await start(token, day, false);
    await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: Array<number>(attempt.questions.length).fill(0),
    });
  }
}

/** Opens the open-question day as a participant at the hardest level, with the open item last. */
async function startOpenQuiz(day = OPEN_DAY) {
  const token = await newParticipant();
  await reachHardestLevel(token);
  const { attempt, text } = await start(token, day, true);
  return { token, attempt, text };
}

/** Answers every multiple-choice question right and writes `written` for the open one. */
async function submit(
  token: string,
  attemptId: string,
  written: string | null,
  choices = 4,
) {
  return post(token, `/quiz/${attemptId}/submit`, {
    answers: [...Array<number | null>(choices).fill(0), null],
    openAnswers: [...Array<string | null>(choices).fill(null), written],
  });
}

const setSwitch = (enabled: boolean) =>
  db.challengeSettings.upsert({
    where: { organizationId: world.organizationId },
    create: {
      organizationId: world.organizationId,
      openQuestionsEnabled: enabled,
    },
    update: { openQuestionsEnabled: enabled },
  });

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  const edition = await world.createEdition(2027, true, {
    startsOn: churchDay(-20),
  });
  for (const day of [...WARM_UP_DAYS, ...OPEN_DAYS]) {
    dayIds.set(
      day,
      await world.createDevotional({
        editionId: edition.id,
        day,
        slug: `dia-${day}`,
        kind: "quiz",
      }),
    );
    await db.challengeQuestion.createMany({
      data: ([1, 2, 3] as const).flatMap((level) =>
        Array.from({ length: 8 }, (_, index) => ({
          organizationId: world.organizationId,
          devotionalId: dayIds.get(day) as string,
          locale: "es",
          level,
          prompt: `Día ${day} nivel ${level} pregunta ${index}`,
          options: ["Correcta", "Otra"],
          correctIndex: 0,
          explanation: "Ef 1:7",
          source: "AI" as const,
          status: "APPROVED" as const,
          model: "test",
        })),
      ),
    });
  }
  for (const day of OPEN_DAYS) {
    await db.challengeOpenQuestion.create({
      data: {
        organizationId: world.organizationId,
        devotionalId: dayIds.get(day) as string,
        locale: "es",
        prompt: `¿Para qué nos escogió Dios? (día ${day})`,
        reference: REFERENCE,
        source: "AUTHOR",
        status: "APPROVED",
      },
    });
  }
  // A pending and a discarded one must never be served.
  for (const status of ["PENDING", "DISCARDED"] as const) {
    await db.challengeOpenQuestion.create({
      data: {
        organizationId: world.organizationId,
        devotionalId: dayIds.get(OPEN_DAY) as string,
        locale: "es",
        prompt: `Pregunta ${status}`,
        reference: REFERENCE,
        source: "AI",
        status,
      },
    });
  }
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("serving the open question", () => {
  test("is off until the pastoral turns it on", async () => {
    const { attempt } = await startOpenQuiz(6);
    expect(attempt.level).toBe(3);
    expect(attempt.questions.every((q) => q.kind === "choice")).toBe(true);
  });

  test("goes last in a level 3 quiz, worth 20, without the reference", async () => {
    await setSwitch(true);
    const { attempt, text } = await startOpenQuiz();
    expect(attempt.level).toBe(3);
    expect(attempt.questions).toHaveLength(5);
    expect(
      attempt.questions.slice(0, 4).every((q) => q.kind === "choice"),
    ).toBe(true);
    expect(attempt.questions[4]).toMatchObject({
      kind: "open",
      options: [],
      level: 3,
      points: 20,
    });
    expect(text).not.toContain("escogió antes");
    expect(text).not.toContain("PENDING");
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(stored.questionIds).toHaveLength(4);
    const served = await db.challengeOpenQuestion.findMany({
      where: { devotionalId: dayIds.get(OPEN_DAY), status: "APPROVED" },
    });
    expect(served.map((question) => question.timesServed)).toEqual([1]);
  });

  test("an app that does not say it supports them is never given one", async () => {
    await setSwitch(true);
    const token = await newParticipant();
    await reachHardestLevel(token);
    const { attempt } = await start(token, 7, false);
    expect(attempt.questions.every((q) => q.kind === "choice")).toBe(true);
  });

  test("a participant below the hardest level never gets one", async () => {
    await setSwitch(true);
    const token = await newParticipant();
    const { attempt } = await start(token, 8, true);
    expect(attempt.level).toBe(1);
    expect(attempt.questions.every((q) => q.kind === "choice")).toBe(true);
  });
});

describe("grading a written answer", () => {
  test("an answer in the line of the reference is worth 20 points", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    const response = await submit(token, attempt.attemptId, REFERENCE);
    expect(response.status).toBe(200);
    const graded = quizAttemptDto.parse(await response.json());
    if (graded.status !== "submitted") throw new Error("expected a result");
    const open = graded.result.questions[4];
    expect(open).toMatchObject({
      kind: "open",
      correctIndex: -1,
      open: { verdict: "ALIGNED", pointsEarned: 20 },
    });
    expect(open?.open?.feedback).toBeTruthy();
    expect(JSON.stringify(graded)).not.toContain("antes de la fundación");
    // 5 for answering + 4 hits at 10 + 20 for the written answer.
    expect(graded.result).toMatchObject({ correctCount: 5, points: 65 });
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(stored.correctPoints).toBe(60);
    expect(stored.points).toBe(130);
    expect(
      await db.challengeOpenAnswer.count({
        where: { attemptId: attempt.attemptId },
      }),
    ).toBe(1);
  });

  test("sending it twice returns the first grade and stores one answer", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    await submit(token, attempt.attemptId, REFERENCE);
    const again = await submit(
      token,
      attempt.attemptId,
      "Hoy fuimos a la playa con la familia",
    );
    const graded = quizAttemptDto.parse(await again.json());
    if (graded.status !== "submitted") throw new Error("expected a result");
    expect(graded.result.questions[4]?.open?.verdict).toBe("ALIGNED");
    expect(
      await db.challengeOpenAnswer.count({
        where: { attemptId: attempt.attemptId },
      }),
    ).toBe(1);
  });

  test("an answer about something else is worth 0 with a kind note", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    const graded = quizAttemptDto.parse(
      await (
        await submit(
          token,
          attempt.attemptId,
          "Hoy fuimos a la playa con la familia",
        )
      ).json(),
    );
    if (graded.status !== "submitted") throw new Error("expected a result");
    expect(graded.result.questions[4]?.open).toMatchObject({
      verdict: "OFF",
      pointsEarned: 0,
    });
    expect(graded.result.questions[4]?.open?.feedback).toBeTruthy();
    expect(graded.result.points).toBe(45);
  });

  test("a very short answer is worth 0 without asking the model", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    const graded = quizAttemptDto.parse(
      await (await submit(token, attempt.attemptId, "no sé")).json(),
    );
    if (graded.status !== "submitted") throw new Error("expected a result");
    const row = await db.challengeOpenAnswer.findFirstOrThrow({
      where: { attemptId: attempt.attemptId },
    });
    expect(row).toMatchObject({ verdict: "OFF", points: 0, model: null });
    expect(graded.result.questions[4]?.open?.pointsEarned).toBe(0);
  });

  test("a blank written answer stores nothing and scores nothing", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    const graded = quizAttemptDto.parse(
      await (await submit(token, attempt.attemptId, null)).json(),
    );
    if (graded.status !== "submitted") throw new Error("expected a result");
    expect(graded.result.points).toBe(45);
    expect(
      await db.challengeOpenAnswer.count({
        where: { attemptId: attempt.attemptId },
      }),
    ).toBe(0);
  });

  test("a grader that is down leaves the answer waiting for the pastoral, with 0 meanwhile", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    const graded = quizAttemptDto.parse(
      await (
        await submit(
          token,
          attempt.attemptId,
          `${REFERENCE} ${FAKE_GRADER_FAILURE_MARKER}`,
        )
      ).json(),
    );
    if (graded.status !== "submitted") throw new Error("expected a result");
    expect(graded.result.questions[4]?.open).toMatchObject({
      verdict: null,
      pointsEarned: 0,
    });
    const row = await db.challengeOpenAnswer.findFirstOrThrow({
      where: { attemptId: attempt.attemptId },
    });
    expect(row.verdict).toBeNull();
    expect(graded.result.points).toBe(45);
  });

  test("text for a multiple-choice question is rejected", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    const response = await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: [0, 0, 0, 0, null],
      openAnswers: ["texto en una de opción múltiple", null, null, null, null],
    });
    expect(response.status).toBe(400);
  });

  test("the result is the same when asked for again", async () => {
    await setSwitch(true);
    const { token, attempt } = await startOpenQuiz(9);
    await submit(token, attempt.attemptId, REFERENCE);
    const again = await call("GET", `${participants()}/quiz/9`, {
      headers: site(token),
    });
    const result = quizAttemptDto.parse(await again.json());
    if (result.status !== "submitted") throw new Error("expected a result");
    expect(result.result.questions[4]?.open?.verdict).toBe("ALIGNED");
  });
});
