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
import {
  getQuestionRepetition,
  syncAuthorQuestions,
} from "../challengeQuestionBank";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

let world: ChallengeWorld;
let editionId: string;
const dayIds = new Map<number, string>();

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

async function openQuiz(token: string, day: number) {
  const response = await post(token, `/quiz/${day}/start`);
  expect(response.status).toBe(200);
  const attempt = quizAttemptDto.parse(await response.json());
  if (attempt.status !== "open") throw new Error("The quiz should be open");
  return attempt;
}

/** Every bank question of these tests has its correct answer at option 0. */
const answerAll = (count: number, hit: boolean): number[] =>
  Array<number>(count).fill(hit ? 0 : 1);

async function play(token: string, day: number, hit: boolean) {
  const attempt = await openQuiz(token, day);
  const response = await post(token, `/quiz/${attempt.attemptId}/submit`, {
    answers: answerAll(attempt.questions.length, hit),
  });
  return quizAttemptDto.parse(await response.json());
}

async function seedBank(
  day: number,
  perLevel: Partial<Record<1 | 2 | 3, number>>,
  status: "APPROVED" | "PENDING" = "APPROVED",
): Promise<void> {
  const devotionalId = dayIds.get(day) as string;
  const rows = ([1, 2, 3] as const).flatMap((level) =>
    Array.from({ length: perLevel[level] ?? 0 }, (_, index) => ({
      organizationId: world.organizationId,
      devotionalId,
      locale: "es",
      level,
      prompt: `Día ${day} nivel ${level} pregunta ${index}`,
      options: ["Correcta", "Otra"],
      correctIndex: 0,
      explanation: "Ef 1:7",
      source: "AI" as const,
      status,
      model: "test",
    })),
  );
  await db.challengeQuestion.createMany({ data: rows });
}

async function levelOf(token: string, day: number): Promise<number> {
  return (await openQuiz(token, day)).level;
}

// Days 3 to 8 are stand-alone quiz days (their author quiz is 2 questions); each has a bank of its
// own. Day 9 is an article with no author quiz, so only its bank can be served.
const DAYS = [3, 4, 5, 6, 7, 8];
const BANK_DAY = 9;
const DISCARDED_DAY = 10;

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  const edition = await world.createEdition(2027, true, {
    startsOn: churchDay(-20),
  });
  editionId = edition.id;
  for (const day of [...DAYS, BANK_DAY, DISCARDED_DAY]) {
    dayIds.set(
      day,
      await world.createDevotional({
        editionId,
        day,
        slug: `dia-${day}`,
        kind: day === BANK_DAY ? "article" : "quiz",
      }),
    );
  }
  for (const day of DAYS) await seedBank(day, { 1: 8, 2: 8, 3: 8 });
  await seedBank(BANK_DAY, { 1: 3, 2: 4 });
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await world.cleanupAudit();
  await fixtures.cleanup();
});

describe("assigning the questions of a quiz", () => {
  test("serves five questions of the first level to a new participant, no answers", async () => {
    const token = await newParticipant();
    const response = await post(token, "/quiz/3/start");
    const text = await response.text();
    expect(text).not.toContain("correctIndex");
    expect(text).not.toContain("Ef 1:7");
    const attempt = quizAttemptDto.parse(JSON.parse(text));
    if (attempt.status !== "open") throw new Error("expected an open quiz");
    expect(attempt.level).toBe(1);
    expect(attempt.questions).toHaveLength(5);
    expect(
      attempt.questions.every((q) => q.level === 1 && q.points === 5),
    ).toBe(true);
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(stored.level).toBe(1);
    expect(stored.questionIds).toHaveLength(5);
  });

  test("starting again returns the very same questions and counts them once", async () => {
    const token = await newParticipant();
    const first = await openQuiz(token, 4);
    const second = await openQuiz(token, 4);
    expect(second.attemptId).toBe(first.attemptId);
    expect(second.questions).toEqual(first.questions);
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: first.attemptId },
    });
    const questions = await db.challengeQuestion.findMany({
      where: { id: { in: stored.questionIds } },
    });
    // The attempt that exists is the only one that counted: a question is served once per attempt.
    const attempts = await db.challengeQuizAttempt.findMany({
      where: { devotionalId: dayIds.get(4) },
    });
    for (const question of questions) {
      const given = attempts.filter((attempt) =>
        attempt.questionIds.includes(question.id),
      ).length;
      expect(question.timesServed).toBe(given);
    }
  });

  test("serves the least served questions of the day first", async () => {
    const day = 5;
    const seen = new Set<string>();
    // Eight questions of level 1 plus the author's two: ten, two quizzes of five cover them all.
    for (let person = 0; person < 2; person++) {
      const attempt = await openQuiz(await newParticipant(), day);
      const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
        where: { id: attempt.attemptId },
      });
      for (const id of stored.questionIds) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
      }
    }
    expect(seen.size).toBe(10);
  });

  test("raises the level after a perfect quiz and lowers it after a failed one", async () => {
    const token = await newParticipant();
    expect(await levelOf(token, 3)).toBe(1);
    const first = await play(token, 3, true);
    expect(first).toMatchObject({ status: "submitted", result: { level: 1 } });
    // 5 hits out of 5 at level 1: next quiz at level 2.
    const second = await openQuiz(token, 4);
    expect(second.level).toBe(2);
    expect(second.questions.every((q) => q.level === 2 && q.points === 7)).toBe(
      true,
    );
    await post(token, `/quiz/${second.attemptId}/submit`, {
      answers: answerAll(5, true),
    });
    expect(await levelOf(token, 5)).toBe(3);
  });

  test("a failed quiz lowers the level and the level never leaves 1 to 3", async () => {
    const token = await newParticipant();
    await play(token, 3, true);
    await play(token, 4, true);
    expect(await levelOf(token, 5)).toBe(3);
    await play(token, 5, false);
    // The window holds 5 misses at 3 and 5 hits at 2: 50%, it stays.
    expect(await levelOf(token, 6)).toBe(3);
    await play(token, 6, false);
    // Now ten misses.
    expect(await levelOf(token, 7)).toBe(2);
    await play(token, 7, false);
    expect(await levelOf(token, 8)).toBe(1);
  });

  test("grades each answer by its own question's level and counts the hits", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token, BANK_DAY);
    // 3 of level 1 and 4 of level 2 are approved: a level 1 quiz borrows two from level 2.
    expect(attempt.questions.map((q) => q.level)).toEqual([1, 1, 1, 2, 2]);
    const graded = quizAttemptDto.parse(
      await (
        await post(token, `/quiz/${attempt.attemptId}/submit`, {
          answers: [0, 0, 0, 0, 0],
        })
      ).json(),
    );
    // 5 for answering, 3 x 5 and 2 x 7.
    expect(graded).toMatchObject({
      status: "submitted",
      result: { correctCount: 5, level: 1, points: 34 },
    });
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(stored.correctPoints).toBe(29);
    expect(stored.points).toBe(68);
    const hit = await db.challengeQuestion.findMany({
      where: { id: { in: stored.questionIds } },
    });
    expect(hit.every((question) => question.timesCorrect >= 1)).toBe(true);
    // Sending the answers again changes no counter.
    await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: [0, 0, 0, 0, 0],
    });
    const again = await db.challengeQuestion.findMany({
      where: { id: { in: stored.questionIds } },
    });
    expect(again.map((q) => q.timesCorrect)).toEqual(
      hit.map((q) => q.timesCorrect),
    );
  });

  test("the ranking scores mixed-level hits the same way", async () => {
    const token = await newParticipant();
    const attempt = await openQuiz(token, BANK_DAY);
    await post(token, `/quiz/${attempt.attemptId}/submit`, {
      answers: [0, 0, 0, 0, 0],
    });
    const progress = await (
      await call("GET", `${participants()}/progress`, { headers: site(token) })
    ).json();
    // Reading an article is 10 points, and the quiz is the 34 above.
    expect((progress as { points: { total: number } }).points.total).toBe(44);
  });

  test("a thin bank serves what it has; pending questions are never served", async () => {
    const day = DISCARDED_DAY;
    await seedBank(day, { 1: 2 }, "PENDING");
    // The author's two questions are all that is approved.
    const attempt = await openQuiz(await newParticipant(), day);
    expect(attempt.questions).toHaveLength(2);
    expect(attempt.questions.every((q) => !q.prompt.startsWith("Día"))).toBe(
      true,
    );
  });

  test("falls back to the author's own quiz when the whole bank is discarded", async () => {
    const day = DISCARDED_DAY;
    await db.challengeQuestion.updateMany({
      where: { devotionalId: dayIds.get(day) },
      data: { status: "DISCARDED" },
    });
    const token = await newParticipant();
    const attempt = await openQuiz(token, day);
    expect(attempt.questions).toHaveLength(2);
    expect(attempt.level).toBe(1);
    const stored = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attempt.attemptId },
    });
    expect(stored.questionIds).toEqual([]);
    const graded = quizAttemptDto.parse(
      await (
        await post(token, `/quiz/${attempt.attemptId}/submit`, {
          answers: [0, 0],
        })
      ).json(),
    );
    expect(graded.status).toBe("submitted");
  });
});

describe("the author's quiz in the bank", () => {
  test("is copied once, approved at the first level, even when published later", async () => {
    const devotionalId = dayIds.get(3) as string;
    await openQuiz(await newParticipant(), 3);
    await openQuiz(await newParticipant(), 3);
    const author = await db.challengeQuestion.findMany({
      where: { devotionalId, source: "AUTHOR" },
    });
    expect(author).toHaveLength(2);
    expect(author.every((q) => q.status === "APPROVED" && q.level === 1)).toBe(
      true,
    );
  });

  test("two first starts at once copy it a single time", async () => {
    const day = DAYS[0] as number;
    const edition = await world.createEdition(2028, false);
    const fresh = await world.createDevotional({
      editionId: edition.id,
      day,
      slug: "fresh",
      kind: "quiz",
    });
    const translations = {
      es: {
        title: "x",
        slug: "x",
        quiz: [
          { prompt: "¿Uno?", options: ["a", "b"], correctIndex: 0 },
          { prompt: "¿Dos?", options: ["a", "b"], correctIndex: 1 },
        ],
      },
    };
    await Promise.all(
      [1, 2, 3].map(() =>
        syncAuthorQuestions({
          organizationId: world.organizationId,
          devotionalId: fresh,
          translations,
        }),
      ),
    );
    expect(
      await db.challengeQuestion.count({
        where: { devotionalId: fresh, source: "AUTHOR" },
      }),
    ).toBe(2);
  });
});

describe("the repetition of a day", () => {
  test("measures the share of a quiz that people of a level share", async () => {
    const [day] = await getQuestionRepetition(world.organizationId, [
      dayIds.get(5) as string,
    ]);
    const level1 = day?.levels.find((item) => item.level === 1);
    expect(level1?.attempts).toBeGreaterThanOrEqual(2);
    expect(level1?.rate).toBeGreaterThanOrEqual(0);
    expect(level1?.rate).toBeLessThanOrEqual(1);
  });
});
