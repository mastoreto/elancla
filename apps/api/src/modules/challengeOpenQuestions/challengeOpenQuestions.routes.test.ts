import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type CreateChallengeDevotionalResponse,
  grant,
  type OpenAnswerDto,
  type OpenAnswersDto,
  type OpenQuestionDto,
  type OpenQuestionListDto,
  type OpenQuestionsSettingsDto,
  PERMISSIONS,
  type ProposeOpenQuestionsResponse,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createFixtures } from "../../../test/support/fixtures";
import { getAuth } from "../../core/auth";
import { resolveOrganizationId } from "../../core/tenancy";
import { ensureBibleVerses } from "../../scripts/importBibleRv1909";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const BASE_YEAR = 2090 + (Number.parseInt(RUN.slice(0, 2), 16) % 8);

let organizationId = "";
let editor = "";
let viewer = "";
let authorProfileId = "";
let editionId = "";
let dayWithText = "";
let dayWithoutText = "";
const devotionalIds: string[] = [];
const participantIds: string[] = [];

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

async function createDay(title: string, day: number, withText: boolean) {
  const created = await call("POST", "/challenges/devotionals", {
    cookie: editor,
    body: { editionId, title },
  });
  expect(created.status).toBe(201);
  const { id } = (await created.json()) as CreateChallengeDevotionalResponse;
  devotionalIds.push(id);
  const saved = await call(
    "PUT",
    `/editorial/challenge-devotional/${id}/draft`,
    {
      cookie: editor,
      body: {
        snapshot: {
          translations: {
            es: {
              title,
              slug: `${title.toLowerCase().replaceAll(" ", "-")}-${RUN}`,
              ...(withText
                ? {
                    body: doc("Dios nos bendijo en Cristo con toda bendición."),
                  }
                : {}),
            },
          },
          day,
          passage: { book: "Eph", chapter: 1, verseFrom: 3, verseTo: 14 },
          authorProfileId,
        },
      },
    },
  );
  expect(saved.status).toBe(200);
  return id;
}

const listOf = async (id: string): Promise<OpenQuestionListDto> => {
  const res = await call(
    "GET",
    `/challenges/devotionals/${id}/open-questions`,
    {
      cookie: editor,
    },
  );
  expect(res.status).toBe(200);
  return (await res.json()) as OpenQuestionListDto;
};

const create = (
  id: string,
  prompt: string,
  reference = "La gracia (Ef 1:7).",
) =>
  call("POST", `/challenges/devotionals/${id}/open-questions`, {
    cookie: editor,
    body: { prompt, reference },
  });

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  await ensureBibleVerses();
  const auth = getAuth();
  editor = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "open-questions-editor", [
      grant(PERMISSIONS.challenges.view),
      grant(PERMISSIONS.challenges.create),
      grant(PERMISSIONS.challenges.edit),
    ]),
  );
  viewer = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "open-questions-viewer", [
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
  const edition = await call("POST", "/challenges/editions", {
    cookie: editor,
    body: {
      year: BASE_YEAR,
      startsOn: `${BASE_YEAR}-01-13`,
      endsOn: `${BASE_YEAR}-01-23`,
      readings: [
        {
          passage: { book: "Eph", chapter: 1, chapterTo: 6 },
          startsOn: `${BASE_YEAR}-01-13`,
          endsOn: `${BASE_YEAR}-01-18`,
        },
      ],
      translations: { es: { title: `Desafío ${BASE_YEAR}` } },
    },
  });
  editionId = ((await edition.json()) as { id: string }).id;
  dayWithText = await createDay("Bendecidos", 1, true);
  dayWithoutText = await createDay("Sin texto", 2, false);
});

afterAll(async () => {
  await db.challengeParticipant.deleteMany({
    where: { id: { in: participantIds } },
  });
  await db.challengeDevotional.deleteMany({
    where: { id: { in: devotionalIds } },
  });
  await db.challengeEdition.deleteMany({ where: { id: editionId } });
  await db.personProfile.deleteMany({ where: { id: authorProfileId } });
  await db.challengeSettings.updateMany({
    where: { organizationId },
    data: { openQuestionsEnabled: false },
  });
  await fixtures.cleanup();
});

describe("the switch", () => {
  test("is off by default and turning it on is audited", async () => {
    const before = await call("GET", "/challenges/open-questions/settings", {
      cookie: editor,
    });
    expect(((await before.json()) as OpenQuestionsSettingsDto).enabled).toBe(
      false,
    );
    const res = await call("PUT", "/challenges/open-questions/settings", {
      cookie: editor,
      body: { enabled: true },
    });
    expect(res.status).toBe(200);
    expect(((await res.json()) as OpenQuestionsSettingsDto).enabled).toBe(true);
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeOpenQuestion.settingsUpdated",
      }),
    ).toHaveLength(1);
  });

  test("a viewer reads it but cannot change it", async () => {
    const read = await call("GET", "/challenges/open-questions/settings", {
      cookie: viewer,
    });
    expect(read.status).toBe(200);
    const write = await call("PUT", "/challenges/open-questions/settings", {
      cookie: viewer,
      body: { enabled: false },
    });
    expect(write.status).toBe(403);
  });
});

describe("the open questions of a day", () => {
  test("starts empty and says whether the day can be proposed", async () => {
    expect(await listOf(dayWithText)).toMatchObject({
      locale: "es",
      canPropose: true,
      questions: [],
    });
    expect((await listOf(dayWithoutText)).canPropose).toBe(false);
  });

  test("a question written by the pastoral is approved at once, audited", async () => {
    const res = await create(
      dayWithText,
      "¿Qué recibimos en Cristo según el pasaje?",
    );
    expect(res.status).toBe(200);
    expect((await res.json()) as OpenQuestionDto).toMatchObject({
      source: "AUTHOR",
      status: "APPROVED",
      reference: "La gracia (Ef 1:7).",
      model: null,
    });
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeOpenQuestion.created",
      }),
    ).toHaveLength(1);
  });

  test("the prompt and the reference are required", async () => {
    const res = await call(
      "POST",
      `/challenges/devotionals/${dayWithText}/open-questions`,
      {
        cookie: editor,
        body: { prompt: "  ", reference: "" },
      },
    );
    expect(res.status).toBe(400);
  });

  test("edits keep the status and are audited with before and after", async () => {
    const [question] = (await listOf(dayWithText)).questions;
    const res = await call(
      "PUT",
      `/challenges/open-questions/${question?.id}`,
      {
        cookie: editor,
        body: {
          prompt: "¿Qué nos dio Dios en Cristo?",
          reference: "Redención por su sangre (1:7).",
        },
      },
    );
    expect(res.status).toBe(200);
    expect((await res.json()) as OpenQuestionDto).toMatchObject({
      status: "APPROVED",
      prompt: "¿Qué nos dio Dios en Cristo?",
    });
    const [audited] = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "challengeOpenQuestion.updated",
    });
    expect(audited?.before).toMatchObject({
      prompt: "¿Qué recibimos en Cristo según el pasaje?",
    });
  });

  test("the AI proposes pending questions with a reference, never repeating", async () => {
    const res = await call(
      "POST",
      `/challenges/devotionals/${dayWithText}/open-questions/propose`,
      {
        cookie: editor,
        body: { count: 2 },
      },
    );
    expect(res.status).toBe(200);
    const { created, list } =
      (await res.json()) as ProposeOpenQuestionsResponse;
    expect(created).toBe(2);
    const proposed = list.questions.filter(
      (question) => question.source === "AI",
    );
    expect(proposed).toHaveLength(2);
    expect(
      proposed.every((q) => q.status === "PENDING" && q.reference !== ""),
    ).toBe(true);
    const again = await call(
      "POST",
      `/challenges/devotionals/${dayWithText}/open-questions/propose`,
      {
        cookie: editor,
        body: { count: 1 },
      },
    );
    const prompts = (
      (await again.json()) as ProposeOpenQuestionsResponse
    ).list.questions.map((question) => question.prompt);
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  test("a day without text cannot be proposed: question_context_missing", async () => {
    const res = await call(
      "POST",
      `/challenges/devotionals/${dayWithoutText}/open-questions/propose`,
      {
        cookie: editor,
        body: { count: 1 },
      },
    );
    expect(res.status).toBe(422);
  });

  test("approves, discards and sends a question back to review", async () => {
    const proposed = (await listOf(dayWithText)).questions.find(
      (q) => q.status === "PENDING",
    );
    for (const status of ["APPROVED", "DISCARDED", "PENDING"] as const) {
      const res = await call(
        "PUT",
        `/challenges/open-questions/${proposed?.id}/status`,
        {
          cookie: editor,
          body: { status },
        },
      );
      expect(res.status).toBe(200);
      expect(((await res.json()) as OpenQuestionDto).status).toBe(status);
    }
  });

  test("a viewer cannot write, and the question of another church is not found", async () => {
    const res = await call(
      "POST",
      `/challenges/devotionals/${dayWithText}/open-questions`,
      {
        cookie: viewer,
        body: { prompt: "¿Algo?", reference: "Algo." },
      },
    );
    expect(res.status).toBe(403);
    const missing = await call(
      "PUT",
      `/challenges/open-questions/${crypto.randomUUID()}/status`,
      {
        cookie: editor,
        body: { status: "APPROVED" },
      },
    );
    expect(missing.status).toBe(404);
  });
});

describe("reviewing the written answers", () => {
  let answerId = "";
  let attemptId = "";

  beforeAll(async () => {
    const participant = await db.challengeParticipant.create({
      data: {
        organizationId,
        client: "WEB",
        locale: "es",
        displayName: `Lectora ${RUN}`,
      },
    });
    participantIds.push(participant.id);
    const [question] = (await listOf(dayWithText)).questions;
    const now = new Date();
    const attempt = await db.challengeQuizAttempt.create({
      data: {
        participantId: participant.id,
        devotionalId: dayWithText,
        locale: "es",
        level: 3,
        questions: [
          { prompt: "mc", options: ["a", "b"], correctIndex: 0, level: 3 },
          {
            kind: "open",
            id: question?.id,
            level: 3,
            prompt: "¿Qué nos dio Dios?",
            options: [],
            correctIndex: -1,
            reference: "Redención",
          },
        ],
        startedAt: now,
        expiresAt: new Date(now.getTime() + 600_000),
        submittedAt: now,
        answers: [0, null],
        correctCount: 1,
        correctPoints: 10,
        points: 30,
      },
    });
    attemptId = attempt.id;
    answerId = (
      await db.challengeOpenAnswer.create({
        data: {
          organizationId,
          attemptId,
          questionId: question?.id as string,
          position: 1,
          text: "Nos dio redención por su sangre y perdón de pecados",
          verdict: null,
          points: 0,
        },
      })
    ).id;
  });

  test("lists the answers waiting for the pastoral, audited", async () => {
    const res = await call(
      "GET",
      `/challenges/editions/${editionId}/open-answers?pending=true`,
      {
        cookie: editor,
      },
    );
    expect(res.status).toBe(200);
    const { answers } = (await res.json()) as OpenAnswersDto;
    expect(answers.map((answer) => answer.id)).toContain(answerId);
    expect(answers.find((answer) => answer.id === answerId)).toMatchObject({
      verdict: null,
      reviewed: false,
      participantLabel: `Lectora ${RUN}`,
    });
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeParticipant.listed",
      }),
    ).toHaveLength(1);
  });

  test("setting the grade by hand regrades the attempt and is audited", async () => {
    const res = await call(
      "PUT",
      `/challenges/open-answers/${answerId}/review`,
      {
        cookie: editor,
        body: { verdict: "ALIGNED" },
      },
    );
    expect(res.status).toBe(200);
    expect((await res.json()) as OpenAnswerDto).toMatchObject({
      verdict: "ALIGNED",
      points: 20,
      reviewed: true,
    });
    // 5 for answering + one hit at level 3 (10) + 20 for the answer, stored doubled.
    const attempt = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attemptId },
    });
    expect(attempt).toMatchObject({
      correctCount: 2,
      correctPoints: 30,
      points: 70,
    });
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeOpenAnswer.reviewed",
      }),
    ).toHaveLength(1);
  });

  test("lowering it takes the points back, and a viewer cannot review", async () => {
    const down = await call(
      "PUT",
      `/challenges/open-answers/${answerId}/review`,
      {
        cookie: editor,
        body: { verdict: "PARTIAL" },
      },
    );
    expect(down.status).toBe(200);
    const attempt = await db.challengeQuizAttempt.findUniqueOrThrow({
      where: { id: attemptId },
    });
    expect(attempt).toMatchObject({
      correctCount: 1,
      correctPoints: 20,
      points: 50,
    });
    const denied = await call(
      "PUT",
      `/challenges/open-answers/${answerId}/review`,
      {
        cookie: viewer,
        body: { verdict: "OFF" },
      },
    );
    expect(denied.status).toBe(403);
  });
});
