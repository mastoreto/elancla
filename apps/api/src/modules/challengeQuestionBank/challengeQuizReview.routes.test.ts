import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type CreateChallengeDevotionalResponse,
  type EditionQuestionRepetitionDto,
  type FlaggedAttemptsDto,
  grant,
  HARD_QUESTIONS_MIN_SERVED,
  type HardQuestionsDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createFixtures } from "../../../test/support/fixtures";
import { getAuth } from "../../core/auth";
import { resolveOrganizationId } from "../../core/tenancy";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const BASE_YEAR = 2090 + (Number.parseInt(RUN.slice(0, 2), 16) % 8);
const HOUR_MS = 3_600_000;

let organizationId = "";
let reviewer = "";
let viewer = "";
let editionId = "";
let otherEditionId = "";
let authorProfileId = "";
const devotionalIds: string[] = [];
const participantIds: string[] = [];
let dayId = "";
let otherDayId = "";
const questionIds: Record<string, string> = {};

async function createEdition(year: number): Promise<string> {
  const res = await call("POST", "/challenges/editions", {
    cookie: reviewer,
    body: {
      year,
      startsOn: `${year}-01-13`,
      endsOn: `${year}-01-23`,
      readings: [
        {
          passage: { book: "Eph", chapter: 1, chapterTo: 6 },
          startsOn: `${year}-01-13`,
          endsOn: `${year}-01-18`,
        },
      ],
      translations: { es: { title: `Desafío ${year}` } },
    },
  });
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
}

async function createDay(edition: string, title: string): Promise<string> {
  const created = await call("POST", "/challenges/devotionals", {
    cookie: reviewer,
    body: { editionId: edition, title },
  });
  expect(created.status).toBe(201);
  const { id } = (await created.json()) as CreateChallengeDevotionalResponse;
  devotionalIds.push(id);
  return id;
}

async function createQuestion(
  key: string,
  spec: {
    devotionalId: string;
    level: 1 | 2 | 3;
    served: number;
    correct: number;
    status?: "APPROVED" | "PENDING";
  },
): Promise<void> {
  const row = await db.challengeQuestion.create({
    data: {
      organizationId,
      devotionalId: spec.devotionalId,
      locale: "es",
      level: spec.level,
      prompt: `Pregunta ${key} ${RUN}`,
      options: ["Correcta", "Otra"],
      correctIndex: 0,
      explanation: "Ef 1:7",
      source: "AI",
      status: spec.status ?? "APPROVED",
      model: "test",
      timesServed: spec.served,
      timesCorrect: spec.correct,
    },
  });
  questionIds[key] = row.id;
}

async function createAttempt(spec: {
  label: string;
  devotionalId: string;
  level: 1 | 2 | 3;
  questions: string[];
  email?: string;
  flagReason?: string;
  leaves?: number;
  points?: number;
}): Promise<string> {
  const participant = await db.challengeParticipant.create({
    data: {
      organizationId,
      client: "WEB",
      locale: "es",
      email: spec.email ?? null,
      displayName: spec.email ? `Persona ${spec.label}` : null,
    },
  });
  participantIds.push(participant.id);
  const startedAt = new Date(Date.now() - HOUR_MS);
  const attempt = await db.challengeQuizAttempt.create({
    data: {
      participantId: participant.id,
      devotionalId: spec.devotionalId,
      locale: "es",
      level: spec.level,
      questionIds: spec.questions.map((key) => questionIds[key] as string),
      questions: [],
      startedAt,
      expiresAt: new Date(startedAt.getTime() + 600_000),
      submittedAt: new Date(startedAt.getTime() + 20_000),
      answers: [],
      leaves: Array.from(
        { length: spec.leaves ?? 0 },
        (_, index) => new Date(startedAt.getTime() + 5_000 + index),
      ),
      points: spec.points ?? 0,
      flagReason: spec.flagReason ?? null,
    },
  });
  return attempt.id;
}

const get = (path: string, cookie: string) => call("GET", path, { cookie });

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  const auth = getAuth();
  reviewer = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "review-editor", [
      grant(PERMISSIONS.challenges.view),
      grant(PERMISSIONS.challenges.create),
      grant(PERMISSIONS.challenges.edit),
      grant(PERMISSIONS.challengeParticipants.view),
    ]),
  );
  viewer = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "review-viewer", [
      grant(PERMISSIONS.challenges.view),
    ]),
  );
  authorProfileId = (
    await db.personProfile.create({
      data: {
        organizationId,
        name: `Autora ${RUN}`,
        roles: { create: [{ context: "DEVOTIONAL_AUTHOR", visible: true }] },
      },
    })
  ).id;
  editionId = await createEdition(BASE_YEAR);
  otherEditionId = await createEdition(BASE_YEAR + 1);
  dayId = await createDay(editionId, "Bendecidos");
  otherDayId = await createDay(otherEditionId, "Otro año");

  await createQuestion("hard", {
    devotionalId: dayId,
    level: 1,
    served: 20,
    correct: 4,
  });
  await createQuestion("easy", {
    devotionalId: dayId,
    level: 1,
    served: 20,
    correct: 19,
  });
  await createQuestion("mid", {
    devotionalId: dayId,
    level: 2,
    served: 12,
    correct: 6,
  });
  await createQuestion("few", {
    devotionalId: dayId,
    level: 3,
    served: HARD_QUESTIONS_MIN_SERVED - 1,
    correct: 0,
  });
  await createQuestion("pending", {
    devotionalId: dayId,
    level: 3,
    served: 30,
    correct: 0,
    status: "PENDING",
  });
  await createQuestion("elsewhere", {
    devotionalId: otherDayId,
    level: 1,
    served: 50,
    correct: 0,
  });

  // Three people got the very same level 1 quiz (100% repetition); two level 2 quizzes share nothing.
  await createAttempt({
    label: "uno",
    devotionalId: dayId,
    level: 1,
    questions: ["hard", "easy"],
    email: `uno-${RUN}@example.com`,
    flagReason: "too_fast",
    leaves: 1,
    points: 15,
  });
  await createAttempt({
    label: "dos",
    devotionalId: dayId,
    level: 1,
    questions: ["hard", "easy"],
  });
  await createAttempt({
    label: "tres",
    devotionalId: dayId,
    level: 1,
    questions: ["hard", "easy"],
    email: `tres-${RUN}@example.com`,
    flagReason: "late",
  });
  await createAttempt({
    label: "cuatro",
    devotionalId: dayId,
    level: 2,
    questions: ["mid"],
  });
  await createAttempt({
    label: "cinco",
    devotionalId: dayId,
    level: 2,
    questions: ["few"],
  });
  // The same flag in another edition must not show up here.
  await createAttempt({
    label: "otro",
    devotionalId: otherDayId,
    level: 1,
    questions: ["elsewhere"],
    flagReason: "too_fast",
  });
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { id: { in: participantIds } },
  });
  await db.challengeDevotional.deleteMany({
    where: { id: { in: devotionalIds } },
  });
  await db.challengeEdition.deleteMany({
    where: { id: { in: [editionId, otherEditionId] } },
  });
  await db.personProfile.deleteMany({ where: { id: authorProfileId } });
  await fixtures.cleanup();
});

describe("the repetition of an edition", () => {
  test("measures each day by level against the 30% target", async () => {
    const res = await get(
      `/challenges/editions/${editionId}/questions/repetition`,
      viewer,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as EditionQuestionRepetitionDto;
    expect(body.editionId).toBe(editionId);
    expect(body.days.map((day) => day.devotionalId)).toEqual([dayId]);
    expect(body.days[0]?.levels).toEqual([
      { level: 1, attempts: 3, rate: 1, aboveTarget: true },
      { level: 2, attempts: 2, rate: 0, aboveTarget: false },
    ]);
  });

  test("an unknown edition is 404", async () => {
    const res = await get(
      `/challenges/editions/${crypto.randomUUID()}/questions/repetition`,
      viewer,
    );
    expect(res.status).toBe(404);
  });
});

describe("the questions people miss the most", () => {
  test("lists approved questions served enough times, most missed first", async () => {
    const res = await get(
      `/challenges/editions/${editionId}/questions/hardest`,
      viewer,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as HardQuestionsDto;
    expect(body.minServed).toBe(HARD_QUESTIONS_MIN_SERVED);
    // "few" is served too little, "pending" is not approved, "elsewhere" is another edition.
    expect(body.items.map((item) => item.questionId)).toEqual([
      questionIds.hard as string,
      questionIds.mid as string,
      questionIds.easy as string,
    ]);
    expect(body.items[0]).toMatchObject({
      devotionalId: dayId,
      level: 1,
      timesServed: 20,
      timesCorrect: 4,
    });
    expect(body.items[0]?.errorRate).toBeCloseTo(0.8);
  });
});

describe("the attempts the server marked", () => {
  test("lists the flagged attempts of the edition with who made them, and audits the read", async () => {
    const res = await get(
      `/challenges/quiz-attempts/flagged?editionId=${editionId}`,
      reviewer,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as FlaggedAttemptsDto;
    expect(body.items.map((item) => item.flagReason).sort()).toEqual([
      "late",
      "too_fast",
    ]);
    const fast = body.items.find((item) => item.flagReason === "too_fast");
    expect(fast).toMatchObject({
      email: `uno-${RUN}@example.com`,
      displayName: "Persona uno",
      devotionalId: dayId,
      level: 1,
      leaves: 1,
      points: 7.5,
    });
    const audited = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "challengeParticipant.listed",
    });
    expect(audited).toHaveLength(1);
  });

  test("names people, so it needs the participants permission", async () => {
    const res = await get(
      `/challenges/quiz-attempts/flagged?editionId=${editionId}`,
      viewer,
    );
    expect(res.status).toBe(403);
  });

  test("an unknown edition is 404", async () => {
    const res = await get(
      `/challenges/quiz-attempts/flagged?editionId=${crypto.randomUUID()}`,
      reviewer,
    );
    expect(res.status).toBe(404);
  });
});
