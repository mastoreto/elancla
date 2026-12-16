import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  participantProgressDto,
  participantSessionDto,
  publicChallengeRankingDto,
  publicDevotionalDto,
  quizAttemptDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import {
  type ChallengeWorld,
  churchDay,
  createChallengeWorld,
} from "../../../test/support/challengeWorld";
import { createFixtures } from "../../../test/support/fixtures";
import { mergeParticipantInto } from "./data";
import { hashParticipantToken } from "./domain";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: ChallengeWorld;
// Day 2 is a stand-alone quiz: two questions whose correct answer is option 0.
const QUIZ_DAY = 2;
const ARTICLE_DAY = 1;

const site = (token?: string) => ({
  Authorization: `Bearer ${world.challengeKey}`,
  "X-Challenge-Client-Ip": fixtures.uniqueIp(),
  ...(token ? { "X-Participant-Token": token } : {}),
});
const participants = () => `/public/v1/${world.slug}/challenge/participants`;
const post = (token: string, path: string, body: unknown = {}) =>
  call("POST", `${participants()}${path}`, { headers: site(token), body });
const get = (token: string, path: string) =>
  call("GET", `${participants()}${path}`, { headers: site(token) });

async function newParticipant(): Promise<string> {
  const response = await call("POST", participants(), {
    headers: site(),
    body: { locale: "es", client: "web" },
  });
  return participantSessionDto.parse(await response.json()).token;
}

async function startQuiz(token: string, day = QUIZ_DAY) {
  const response = await post(token, `/quiz/${day}/start`);
  expect(response.status).toBe(200);
  return quizAttemptDto.parse(await response.json());
}
async function openQuiz(token: string) {
  const attempt = await startQuiz(token);
  if (attempt.status !== "open") throw new Error("The quiz should be open");
  return attempt;
}
const points = async (token: string): Promise<number> =>
  participantProgressDto.parse(await (await get(token, "/progress")).json())
    .points.total;

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  const edition = await world.createEdition(2027, true, {
    startsOn: churchDay(0),
  });
  await world.createDevotional({
    editionId: edition.id,
    day: ARTICLE_DAY,
    slug: "luz",
  });
  await world.createDevotional({
    editionId: edition.id,
    day: QUIZ_DAY,
    slug: "mar",
    kind: "quiz",
  });
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("server-graded quiz attempts", () => {
  test("starting serves the questions without answers and the time limit", async () => {
    const token = await newParticipant();
    const response = await post(token, `/quiz/${QUIZ_DAY}/start`);
    const text = await response.text();
    expect(text).not.toContain("correctIndex");
    expect(text).not.toContain("explanation");
    const attempt = quizAttemptDto.parse(JSON.parse(text));
    expect(attempt).toMatchObject({
      status: "open",
      timeLimitSeconds: 600,
      leaves: 0,
      penaltyPoints: 0,
    });
    if (attempt.status !== "open") return;
    expect(attempt.questions).toHaveLength(2);
    expect(attempt.remainingSeconds).toBeGreaterThan(590);
  });

  test("starting again returns the same open attempt: one attempt per day", async () => {
    const token = await newParticipant();
    const first = await openQuiz(token);
    const second = await openQuiz(token);
    expect(second.attemptId).toBe(first.attemptId);
    expect(
      await db.challengeQuizAttempt.count({
        where: { id: first.attemptId },
      }),
    ).toBe(1);
  });

  test("the state route starts nothing", async () => {
    const token = await newParticipant();
    const attemptsBefore = await db.challengeQuizAttempt.count({
      where: { participant: { organizationId: world.organizationId } },
    });
    const before = await get(token, `/quiz/${QUIZ_DAY}`);
    expect(await before.json()).toEqual({
      status: "not_started",
      fairPlay: { enabled: true, message: null },
    });
    expect(
      await db.challengeQuizAttempt.count({
        where: { participant: { organizationId: world.organizationId } },
      }),
    ).toBe(attemptsBefore);
    await startQuiz(token);
    const open = quizAttemptDto.parse(
      await (await get(token, `/quiz/${QUIZ_DAY}`)).json(),
    );
    expect(open.status).toBe("open");
  });

  test("submitting grades on the server, reveals the answers and scores the day", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    const response = await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: [0, 1],
    });
    expect(response.status).toBe(200);
    const graded = quizAttemptDto.parse(await response.json());
    expect(graded).toMatchObject({
      status: "submitted",
      result: {
        correctCount: 1,
        total: 2,
        leaves: 0,
        penaltyPoints: 0,
        points: 10,
      },
    });
    if (graded.status !== "submitted") return;
    expect(graded.result.questions[0]).toMatchObject({
      correctIndex: 0,
      answer: 0,
    });
    // A stand-alone quiz day: 5 for answering and 5 for the hit.
    expect(await points(token)).toBe(10);
    // Sending it again returns the first grade and changes nothing.
    const again = await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: [0, 0],
    });
    expect(quizAttemptDto.parse(await again.json())).toEqual(graded);
    expect(await points(token)).toBe(10);
  });

  test("a leave costs 7.5 points and the quiz never goes below zero", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    // Reports less than a second apart are the same absence.
    const leave = () => post(token, `/quiz/${attempt.attemptId}/leave`);
    expect(await (await leave()).json()).toEqual({
      leaves: 1,
      penaltyPoints: 7.5,
    });
    expect(await (await leave()).json()).toEqual({
      leaves: 1,
      penaltyPoints: 7.5,
    });
    await db.challengeQuizAttempt.update({
      where: { id: stored.id },
      data: { leaves: [new Date(Date.now() - 5000)] },
    });
    expect(await (await leave()).json()).toEqual({
      leaves: 2,
      penaltyPoints: 15,
    });
    const graded = quizAttemptDto.parse(
      await (
        await post(token, `/quiz/${attempt.attemptId}/submit`, {
          answers: [0, 0],
        })
      ).json(),
    );
    // 5 + 2 x 5 = 15, minus 15: nothing left, and never negative.
    expect(graded).toMatchObject({
      status: "submitted",
      result: { leaves: 2, penaltyPoints: 15, points: 0, correctCount: 2 },
    });
    expect(await points(token)).toBe(0);
  });

  test("one leave takes 7.5 off a perfect quiz: the ranking carries halves", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    await post(token, `/quiz/${attempt.attemptId}/leave`);
    await post(token, `/quiz/${attempt.attemptId}/submit`, { answers: [0, 0] });
    // 5 + 2 x 5 - 7.5
    expect(await points(token)).toBe(7.5);
    const ranking = publicChallengeRankingDto.parse(
      await (
        await call("GET", `/public/v1/${world.slug}/challenge/ranking`, {
          headers: site(token),
        })
      ).json(),
    );
    expect(ranking.me?.points).toBe(7.5);
  });

  test("an attempt overrides answers sent with the old route", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    await call("PUT", `${participants()}/progress/${QUIZ_DAY}`, {
      headers: site(token),
      body: { quizAnswers: [0, 0] },
    });
    // The attempt is still open: the old answers do not count behind its back.
    expect(await points(token)).toBe(0);
    await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: [1, 1],
    });
    expect(await points(token)).toBe(5);
  });

  test("answers that do not fit the quiz are refused", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    const path = `/quiz/${attempt.attemptId}/submit`;
    expect((await post(token, path, { answers: [0] })).status).toBe(400);
    expect((await post(token, path, { answers: [0, 2] })).status).toBe(400);
    expect((await post(token, path, { answers: "no" })).status).toBe(400);
    expect((await post(token, path, { answers: [0, null] })).status).toBe(200);
  });

  test("an attempt belongs to its participant", async () => {
    const owner = await newParticipant();
    const intruder = await newParticipant();
    const attempt = await openQuiz(owner);
    expect(
      (
        await post(intruder, `/quiz/${attempt.attemptId}/submit`, {
          answers: [0, 0],
        })
      ).status,
    ).toBe(404);
    expect(
      (await post(intruder, `/quiz/${attempt.attemptId}/leave`)).status,
    ).toBe(404);
  });

  test("a closed quiz takes no more leaves and returns its result when started again", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    await post(token, `/quiz/${attempt.attemptId}/submit`, { answers: [0, 0] });
    expect((await post(token, `/quiz/${attempt.attemptId}/leave`)).status).toBe(
      409,
    );
    const restart = await startQuiz(token);
    expect(restart.status).toBe("submitted");
  });

  test("an attempt whose time ran out is closed blank and scores nothing", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    await db.challengeQuizAttempt.update({
      where: { id: attempt.attemptId },
      data: {
        startedAt: new Date(Date.now() - 20 * 60_000),
        expiresAt: new Date(Date.now() - 10 * 60_000),
      },
    });
    const state = quizAttemptDto.parse(
      await (await get(token, `/quiz/${QUIZ_DAY}`)).json(),
    );
    expect(state).toMatchObject({
      status: "submitted",
      result: { correctCount: 0, points: 0 },
    });
    expect((await startQuiz(token)).status).toBe("submitted");
    const row = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(row.flagReason).toBeNull();
  });

  test("coming back to an open attempt later counts a leave", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token);
    await db.challengeQuizAttempt.update({
      where: { id: attempt.attemptId },
      data: { startedAt: new Date(Date.now() - 60_000) },
    });
    const back = await openQuiz(token);
    expect(back).toMatchObject({ leaves: 1, penaltyPoints: 7.5 });
  });

  test("flags the attempts that look irregular for the CRM to review", async () => {
    const fast = await newParticipant();
    const attempt = await openQuiz(fast);
    await post(fast, `/quiz/${attempt.attemptId}/submit`, { answers: [0, 0] });
    const row = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(row.flagReason).toBe("too_fast");
    expect(row.points).toBe(30);
    expect(row.penaltyPoints).toBe(0);

    const slow = await newParticipant();
    const second = await openQuiz(slow);
    await db.challengeQuizAttempt.update({
      where: { id: second.attemptId },
      data: {
        startedAt: new Date(Date.now() - 580_000),
        expiresAt: new Date(Date.now() + 20_000),
      },
    });
    await post(slow, `/quiz/${second.attemptId}/submit`, { answers: [0, 0] });
    expect(
      (
        await db.challengeQuizAttempt.findUniqueOrThrow({
          where: { id: second.attemptId },
        })
      ).flagReason,
    ).toBe("near_full_time_no_leaves");
  });

  test("a day without a quiz, or not released, cannot be started", async () => {
    const token = await newParticipant();
    expect((await post(token, `/quiz/${ARTICLE_DAY}/start`)).status).toBe(404);
    expect((await post(token, "/quiz/9/start")).status).toBe(404);
  });

  test("a day answered with the old app shows as submitted and cannot be replayed", async () => {
    const token = await newParticipant();
    const attemptsBefore = await db.challengeQuizAttempt.count({
      where: { participant: { organizationId: world.organizationId } },
    });
    await call("PUT", `${participants()}/progress/${QUIZ_DAY}`, {
      headers: site(token),
      body: { quizAnswers: [0, 1] },
    });
    expect(await points(token)).toBe(10);
    const state = await startQuiz(token);
    expect(state).toMatchObject({
      status: "submitted",
      result: { correctCount: 1, points: 10 },
    });
    expect(
      await db.challengeQuizAttempt.count({
        where: { participant: { organizationId: world.organizationId } },
      }),
    ).toBe(attemptsBefore);
  });

  test("the quiz routes need the participant", async () => {
    expect(
      (
        await call("POST", `${participants()}/quiz/${QUIZ_DAY}/start`, {
          headers: site(),
          body: {},
        })
      ).status,
    ).toBe(401);
  });
});

describe("merging participants", () => {
  test("the attempts of an anonymous device move to the account it signs in as", async () => {
    const anonymous = await newParticipant();
    const target = await newParticipant();
    const attempt = await openQuiz(anonymous);
    const rows = async (token: string) => {
      const me = await db.challengeParticipantToken.findFirstOrThrow({
        where: { tokenHash: hashParticipantToken(token) },
      });
      return me.participantId;
    };
    const fromId = await rows(anonymous);
    const intoId = await rows(target);
    await db.$transaction((tx) => mergeParticipantInto(tx, fromId, intoId));
    const moved = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(moved.participantId).toBe(intoId);
  });

  test("the target's own attempt for a day stands", async () => {
    const anonymous = await newParticipant();
    const target = await newParticipant();
    await openQuiz(anonymous);
    const kept = await openQuiz(target);
    const idOf = async (token: string) =>
      (
        await db.challengeParticipantToken.findFirstOrThrow({
          where: { tokenHash: hashParticipantToken(token) },
        })
      ).participantId;
    const intoId = await idOf(target);
    await db.$transaction(async (tx) =>
      mergeParticipantInto(tx, await idOf(anonymous), intoId),
    );
    const left = await db.challengeQuizAttempt.findMany({
      where: { participantId: intoId },
    });
    expect(left.map((row) => row.id)).toEqual([kept.attemptId]);
  });
});

describe("the devotional for clients that grade on the server", () => {
  const devotional = (query: string) =>
    call(
      "GET",
      `/public/v1/${world.slug}/challenge/devotionals/mar?locale=es${query}`,
      { headers: { Authorization: `Bearer ${world.challengeKey}` } },
    );

  test("keeps the quiz (with its answers) for the app up to 0.2.2", async () => {
    const body = publicDevotionalDto.parse(await (await devotional("")).json());
    expect(body.quiz?.[0]?.correctIndex).toBe(0);
  });

  test("hides the quiz when asked for server grading, but still says there is one", async () => {
    const response = await devotional("&grading=server");
    const text = await response.text();
    expect(text).not.toContain("correctIndex");
    const body = publicDevotionalDto.parse(JSON.parse(text));
    expect(body.quiz).toBeNull();
    expect(body.hasQuiz).toBe(true);
  });
});
