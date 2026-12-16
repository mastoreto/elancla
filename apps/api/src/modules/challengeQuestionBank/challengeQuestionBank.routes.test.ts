import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type ApproveLevelResponse,
  type ChallengeQuestionBankDto,
  type ChallengeQuestionDto,
  type CollectQuestionsResponse,
  type CreateChallengeDevotionalResponse,
  type EditionQuestionsDto,
  type GenerateEditionQuestionsResponse,
  type GenerateQuestionsResponse,
  grant,
  PERMISSIONS,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { auditRowsOf, requestIdOf } from "../../../test/support/auditRows";
import { createFixtures } from "../../../test/support/fixtures";
import { getAuth } from "../../core/auth";
import type { AuthenticatedContext } from "../../core/context";
import { getStorageEnv } from "../../core/storage";
import { resolveOrganizationId } from "../../core/tenancy";
import { ensureBibleVerses } from "../../scripts/importBibleRv1909";
import { createFakeQuestionGenerator, type QuestionGenerator } from "./lib";
import { generateDayQuestions } from "./useCases";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const RUN = crypto.randomUUID().slice(0, 8);
const BASE_YEAR = 2050 + (Number.parseInt(RUN.slice(0, 2), 16) % 20);
const PER_LEVEL = 25;
const LEVELS = [1, 2, 3] as const;

let organizationId = "";
let editor = "";
let viewer = "";
let authorProfileId = "";
let editionId = "";
let dayWithText = "";
let dayWithoutText = "";
let dayForEdition = "";
const devotionalIds: string[] = [];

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

const bankOf = async (id: string): Promise<ChallengeQuestionBankDto> => {
  const res = await call("GET", `/challenges/devotionals/${id}/questions`, {
    cookie: editor,
  });
  expect(res.status).toBe(200);
  return (await res.json()) as ChallengeQuestionBankDto;
};
const level = (bank: ChallengeQuestionBankDto, wanted: number) => {
  const found = bank.levels.find((item) => item.level === wanted);
  if (!found) throw new Error(`No level ${wanted}`);
  return found;
};
const generate = (id: string, levels?: number[]) =>
  call("POST", `/challenges/devotionals/${id}/questions/generate`, {
    cookie: editor,
    body: levels ? { levels } : {},
  });
const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  await ensureBibleVerses();
  const auth = getAuth();
  editor = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "questions-editor", [
      grant(PERMISSIONS.challenges.view),
      grant(PERMISSIONS.challenges.create),
      grant(PERMISSIONS.challenges.edit),
    ]),
  );
  viewer = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "questions-viewer", [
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
  dayForEdition = await createDay("Elegidos", 3, true);
});

afterAll(async () => {
  await db.challengeDevotional.deleteMany({
    where: { id: { in: devotionalIds } },
  });
  await db.challengeEdition.deleteMany({ where: { id: editionId } });
  await db.personProfile.deleteMany({ where: { id: authorProfileId } });
  await fixtures.cleanup();
});

describe("the bank of a day", () => {
  test("starts empty, below the minimum, and says whether the day can be generated", async () => {
    const bank = await bankOf(dayWithText);
    expect(bank).toMatchObject({
      locale: "es",
      canGenerate: true,
      pendingRequests: 0,
    });
    expect(bank.levels.map((item) => item.level)).toEqual([1, 2, 3]);
    expect(level(bank, 1)).toMatchObject({
      approved: 0,
      pending: 0,
      belowMinimum: true,
    });
    expect((await bankOf(dayWithoutText)).canGenerate).toBe(false);
  });

  test("generates 25 pending questions per level with the fake generator, audited", async () => {
    const res = await generate(dayWithText);
    expect(res.status).toBe(200);
    const { report, bank } = (await res.json()) as GenerateQuestionsResponse;
    expect(report).toMatchObject({
      created: PER_LEVEL * 3,
      duplicates: 0,
      failedLevels: [],
    });
    for (const wanted of LEVELS) {
      const own = level(bank, wanted);
      expect(own.pending).toBe(PER_LEVEL);
      expect(
        own.questions.every((q) => q.source === "AI" && q.status === "PENDING"),
      ).toBe(true);
      expect(own.questions[0]?.model).toBe("fake-question-generator");
    }
    const audited = await auditRowsOf({
      requestId: requestIdOf(res),
      action: "challengeQuestion.generated",
    });
    expect(audited).toHaveLength(1);
  });

  test("a second generation adds nothing: every level already has 25", async () => {
    const res = await generate(dayWithText);
    const { report } = (await res.json()) as GenerateQuestionsResponse;
    expect(report.created).toBe(0);
  });

  test("discarding makes room: only what is missing is generated, with new prompts", async () => {
    const bank = await bankOf(dayWithText);
    const doomed = level(bank, 1).questions.slice(0, 3);
    for (const question of doomed) {
      const res = await call(
        "PUT",
        `/challenges/questions/${question.id}/status`,
        {
          cookie: editor,
          body: { status: "DISCARDED" },
        },
      );
      expect(res.status).toBe(200);
    }
    const res = await generate(dayWithText, [1]);
    const { report, bank: after } =
      (await res.json()) as GenerateQuestionsResponse;
    expect(report.created).toBe(3);
    const prompts = level(after, 1).questions.map((q) => q.prompt);
    expect(new Set(prompts).size).toBe(prompts.length);
    expect(level(after, 1)).toMatchObject({ pending: PER_LEVEL, discarded: 3 });
  });

  test("approves one question, edits another keeping its status, approves a whole level", async () => {
    const bank = await bankOf(dayWithText);
    const [first, second] = level(bank, 2).questions as [
      ChallengeQuestionDto,
      ChallengeQuestionDto,
    ];
    const approved = await call(
      "PUT",
      `/challenges/questions/${first.id}/status`,
      {
        cookie: editor,
        body: { status: "APPROVED" },
      },
    );
    expect(((await approved.json()) as ChallengeQuestionDto).status).toBe(
      "APPROVED",
    );

    const edited = await call("PUT", `/challenges/questions/${second.id}`, {
      cookie: editor,
      body: {
        prompt: "¿Qué hizo Dios por nosotros en Cristo?",
        options: ["Nos bendijo", "Nos olvidó", "Nos dejó"],
        correctIndex: 0,
        explanation: "Efesios 1:3 dice que nos bendijo con toda bendición.",
      },
    });
    expect(edited.status).toBe(200);
    expect(await edited.json()).toMatchObject({
      id: second.id,
      prompt: "¿Qué hizo Dios por nosotros en Cristo?",
      status: "PENDING",
    });

    const all = await call(
      "POST",
      `/challenges/devotionals/${dayWithText}/questions/approve-level`,
      {
        cookie: editor,
        body: { level: 2 },
      },
    );
    const result = (await all.json()) as ApproveLevelResponse;
    expect(result.approved).toBe(PER_LEVEL - 1);
    expect(level(result.bank, 2)).toMatchObject({
      approved: PER_LEVEL,
      pending: 0,
      belowMinimum: false,
    });
    expect(level(result.bank, 1).belowMinimum).toBe(true);
  });

  test("an edit that breaks the rules is refused", async () => {
    const [question] = level(await bankOf(dayWithText), 3).questions;
    const res = await call("PUT", `/challenges/questions/${question?.id}`, {
      cookie: editor,
      body: {
        prompt: "¿Cuál?",
        options: ["Una", "Una", "Dos"],
        correctIndex: 0,
        explanation: "Ef 1:3.",
      },
    });
    expect(res.status).toBe(400);
  });

  test("a day without text cannot be generated: 422 with its code", async () => {
    const res = await generate(dayWithoutText);
    expect(res.status).toBe(422);
    expect(await codeOf(res)).toBe("question_context_missing");
  });

  test("unknown ids are 404 and a viewer can read but not change anything", async () => {
    const unknown = crypto.randomUUID();
    expect(
      (
        await call("GET", `/challenges/devotionals/${unknown}/questions`, {
          cookie: editor,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await call("PUT", `/challenges/questions/${unknown}/status`, {
          cookie: editor,
          body: { status: "APPROVED" },
        })
      ).status,
    ).toBe(404);
    const [question] = level(await bankOf(dayWithText), 1).questions;
    expect(
      (
        await call("GET", `/challenges/devotionals/${dayWithText}/questions`, {
          cookie: viewer,
        })
      ).status,
    ).toBe(200);
    const denied = [
      call(
        "POST",
        `/challenges/devotionals/${dayWithText}/questions/generate`,
        { cookie: viewer, body: {} },
      ),
      call("PUT", `/challenges/questions/${question?.id}/status`, {
        cookie: viewer,
        body: { status: "APPROVED" },
      }),
      call("POST", `/challenges/editions/${editionId}/questions/generate`, {
        cookie: viewer,
      }),
    ];
    for (const res of await Promise.all(denied)) expect(res.status).toBe(403);
    expect(
      (await call("GET", `/challenges/devotionals/${dayWithText}/questions`))
        .status,
    ).toBe(401);
  });
});

describe("generation that fails", () => {
  const ctx = () =>
    ({
      requestId: crypto.randomUUID(),
      user: null,
      organizationId,
      access: null,
      ip: null,
      userAgent: null,
    }) as unknown as AuthenticatedContext;

  test("one failing level keeps the others and is reported", async () => {
    const fake = createFakeQuestionGenerator();
    const flaky: QuestionGenerator = {
      ...fake,
      generateLevel: (request) =>
        request.level === 2
          ? Promise.reject(new Error("provider down"))
          : fake.generateLevel(request),
    };
    const { report, bank } = await generateDayQuestions(
      ctx(),
      dayForEdition,
      {},
      { generator: flaky },
    );
    expect(report.failedLevels).toEqual([2]);
    expect(report.created).toBe(PER_LEVEL * 2);
    expect(level(bank, 2).pending).toBe(0);
    await db.challengeQuestion.deleteMany({
      where: { devotionalId: dayForEdition },
    });
  });

  test("when every level fails the error reaches the caller and nothing is stored", async () => {
    const broken: QuestionGenerator = {
      ...createFakeQuestionGenerator(),
      generateLevel: () =>
        Promise.reject(new Error("OpenAI rejected the API key")),
    };
    await expect(
      generateDayQuestions(ctx(), dayForEdition, {}, { generator: broken }),
    ).rejects.toThrow("OpenAI rejected the API key");
    expect(
      await db.challengeQuestion.count({
        where: { devotionalId: dayForEdition },
      }),
    ).toBe(0);
  });

  test("the church's guide is saved by an editor and reaches every generation request", async () => {
    const guide =
      "Preguntá por personajes y lugares; evitá preguntas de fechas.";
    const denied = await call("PUT", "/challenges/questions/guide", {
      cookie: viewer,
      body: { guide },
    });
    expect(denied.status).toBe(403);
    const saved = await call("PUT", "/challenges/questions/guide", {
      cookie: editor,
      body: { guide: `  ${guide}  ` },
    });
    expect(saved.status).toBe(200);
    const read = await call("GET", "/challenges/questions/guide", {
      cookie: viewer,
    });
    expect(await read.json()).toEqual({ guide });

    const seen: string[] = [];
    const fake = createFakeQuestionGenerator();
    const spy: QuestionGenerator = {
      ...fake,
      generateLevel: (request) => {
        seen.push(request.guide);
        return fake.generateLevel(request);
      },
    };
    await generateDayQuestions(
      ctx(),
      dayForEdition,
      { levels: [1] },
      { generator: spy },
    );
    expect(seen).toEqual([guide]);

    await call("PUT", "/challenges/questions/guide", {
      cookie: editor,
      body: { guide: "" },
    });
    await db.challengeQuestion.deleteMany({
      where: { devotionalId: dayForEdition },
    });
  });
});

describe("the bank of an edition", () => {
  const editionQuestions = async (): Promise<EditionQuestionsDto> =>
    (await (
      await call("GET", `/challenges/editions/${editionId}/questions`, {
        cookie: editor,
      })
    ).json()) as EditionQuestionsDto;

  test("queues one batch with a request per missing level and lists the skipped days", async () => {
    const res = await call(
      "POST",
      `/challenges/editions/${editionId}/questions/generate`,
      {
        cookie: editor,
      },
    );
    expect(res.status).toBe(200);
    const queued = (await res.json()) as GenerateEditionQuestionsResponse;
    expect(queued.requested).toBe(3);
    expect(queued.batch).toMatchObject({
      status: "SUBMITTED",
      requests: 3,
      collected: 0,
    });
    const reasons = Object.fromEntries(
      queued.skipped.map((day) => [day.devotionalId, day.reason]),
    );
    expect(reasons[dayWithoutText]).toBe("no_text");
    expect(reasons[dayWithText]).toBe("already_full");
    expect(reasons[dayForEdition]).toBeUndefined();
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeQuestion.batchSubmitted",
      }),
    ).toHaveLength(1);
  });

  test("asking again while the batch runs queues nothing and says why", async () => {
    const res = await call(
      "POST",
      `/challenges/editions/${editionId}/questions/generate`,
      { cookie: editor },
    );
    const again = (await res.json()) as GenerateEditionQuestionsResponse;
    expect(again).toMatchObject({ batch: null, requested: 0 });
    expect(
      again.skipped.find((day) => day.devotionalId === dayForEdition)?.reason,
    ).toBe("in_progress");
    expect((await bankOf(dayForEdition)).pendingRequests).toBe(3);
  });

  test("collecting stores the answers as pending questions and closes the batch", async () => {
    const res = await call(
      "POST",
      `/challenges/editions/${editionId}/questions/collect`,
      { cookie: editor },
    );
    expect(res.status).toBe(200);
    expect((await res.json()) as CollectQuestionsResponse).toEqual({
      waiting: 0,
      finished: 1,
      created: PER_LEVEL * 3,
      errors: [],
    });
    const bank = await bankOf(dayForEdition);
    expect(bank.pendingRequests).toBe(0);
    for (const wanted of LEVELS)
      expect(level(bank, wanted).pending).toBe(PER_LEVEL);

    const overview = await editionQuestions();
    expect(overview.batches[0]).toMatchObject({
      status: "COMPLETED",
      requests: 3,
      collected: 3,
      failed: 0,
    });
    const day = overview.days.find(
      (item) => item.devotionalId === dayForEdition,
    );
    expect(day).toMatchObject({
      day: 3,
      title: "Elegidos",
      pending: [25, 25, 25],
      approved: [0, 0, 0],
    });

    const again = (await (
      await call(
        "POST",
        `/challenges/editions/${editionId}/questions/collect`,
        { cookie: editor },
      )
    ).json()) as CollectQuestionsResponse;
    expect(again).toMatchObject({ waiting: 0, finished: 0, created: 0 });
  });

  test("a hole left by a discarded question is refilled through a batch of one request", async () => {
    const [doomed] = level(await bankOf(dayWithText), 2).questions;
    await call("PUT", `/challenges/questions/${doomed?.id}/status`, {
      cookie: editor,
      body: { status: "DISCARDED" },
    });
    const queued = (await (
      await call(
        "POST",
        `/challenges/editions/${editionId}/questions/generate`,
        { cookie: editor },
      )
    ).json()) as GenerateEditionQuestionsResponse;
    expect(queued.requested).toBe(1);
    const collected = (await (
      await call(
        "POST",
        `/challenges/editions/${editionId}/questions/collect`,
        { cookie: editor },
      )
    ).json()) as CollectQuestionsResponse;
    expect(collected).toMatchObject({ finished: 1, created: 1, errors: [] });
  });

  test("the daily cron entry needs the cron secret and collects too", async () => {
    expect(
      (await call("GET", "/internal/challenge/questions/collect")).status,
    ).toBe(401);
    const ok = await call("GET", "/internal/challenge/questions/collect", {
      headers: { Authorization: `Bearer ${getStorageEnv().CRON_SECRET}` },
    });
    expect(ok.status).toBe(200);
    expect(((await ok.json()) as CollectQuestionsResponse).errors).toEqual([]);
  });
});
