import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type ChallengeDevotionalListDto,
  type ChallengeDevotionalListItemDto,
  type ChallengeEditionDto,
  type ChallengeEditionListDto,
  type CreateChallengeDevotionalResponse,
  grant,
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
// Years far from real editions, different on each run.
const BASE_YEAR = 2050 + (Number.parseInt(RUN.slice(0, 2), 16) % 20);
// An edition of this year has already ended.
const PAST_YEAR = 2000 + (Number.parseInt(RUN.slice(0, 2), 16) % 25);

let organizationId = "";
let admin = "";
let editor = "";
let authorProfileId = "";
let previouslyActive: string | null = null;
const editionIds: string[] = [];
const devotionalIds: string[] = [];
const profileIds: string[] = [];

const body = (year: number, overrides: Record<string, unknown> = {}) => ({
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
  ...overrides,
});

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

async function createEdition(
  year: number,
  overrides: Record<string, unknown> = {},
): Promise<ChallengeEditionDto> {
  const res = await call("POST", "/challenges/editions", {
    cookie: editor,
    body: body(year, overrides),
  });
  expect(res.status).toBe(201);
  const edition = (await res.json()) as ChallengeEditionDto;
  editionIds.push(edition.id);
  return edition;
}

async function createDevotional(
  editionId: string,
  title: string,
  kind?: "article" | "quiz",
) {
  const res = await call("POST", "/challenges/devotionals", {
    cookie: editor,
    body: { editionId, title, ...(kind ? { kind } : {}) },
  });
  expect(res.status).toBe(201);
  const { id } = (await res.json()) as CreateChallengeDevotionalResponse;
  devotionalIds.push(id);
  return id;
}

const fullSnapshot = (slug: string, day: number, author = authorProfileId) => ({
  translations: {
    es: { title: `Devocional ${slug}`, slug, body: doc("Gracia") },
  },
  day,
  passage: { book: "Eph", chapter: 1 },
  authorProfileId: author,
});

const quizQuestions = [
  { prompt: "¿Quién escribió?", options: ["Pablo", "Pedro"], correctIndex: 0 },
  { prompt: "¿A quién?", options: ["Efeso", "Roma"], correctIndex: 0 },
];

const quizSnapshot = (slug: string, day: number, linked?: string) => ({
  kind: "quiz",
  translations: {
    es: { title: `Cuestionario ${slug}`, slug, quiz: quizQuestions },
  },
  day,
  passage: { book: "Eph", chapter: 1 },
  authorProfileId,
  ...(linked ? { linkedDevotionalId: linked } : {}),
});

async function saveAndPublish(id: string, snapshot: unknown) {
  const saved = await call(
    "PUT",
    `/editorial/challenge-devotional/${id}/draft`,
    { cookie: admin, body: { snapshot } },
  );
  expect(saved.status).toBe(200);
  return call("POST", `/editorial/challenge-devotional/${id}/publish`, {
    cookie: admin,
  });
}

beforeAll(async () => {
  organizationId = await resolveOrganizationId();
  previouslyActive =
    (
      await db.challengeEdition.findFirst({
        where: { organizationId, isActive: true },
        select: { id: true },
      })
    )?.id ?? null;
  const auth = getAuth();
  editor = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "challenges-editor", [
      grant(PERMISSIONS.challenges.view),
      grant(PERMISSIONS.challenges.create),
      grant(PERMISSIONS.challenges.edit),
      grant(PERMISSIONS.challenges.delete),
    ]),
  );
  admin = await fixtures.signIn(
    auth,
    await fixtures.passwordUser(auth, "challenges-admin", [
      grant(PERMISSIONS.challenges.view),
      grant(PERMISSIONS.challenges.create),
      grant(PERMISSIONS.challenges.edit),
      grant(PERMISSIONS.challenges.delete),
      grant(PERMISSIONS.challenges.publish),
    ]),
  );
  const author = await db.personProfile.create({
    data: {
      organizationId,
      name: `Autora ${RUN}`,
      roles: { create: [{ context: "DEVOTIONAL_AUTHOR", visible: true }] },
    },
  });
  authorProfileId = author.id;
  profileIds.push(author.id);
});

afterAll(async () => {
  await db.challengeEdition.updateMany({
    where: { organizationId, isActive: true },
    data: { isActive: false },
  });
  if (previouslyActive) {
    await db.challengeEdition.update({
      where: { id: previouslyActive },
      data: { isActive: true },
    });
  }
  // The revisions go with their author in `fixtures.cleanup()`.
  await db.challengeDevotional.deleteMany({
    where: { id: { in: devotionalIds } },
  });
  await db.challengeEdition.deleteMany({ where: { id: { in: editionIds } } });
  await db.personProfile.deleteMany({ where: { id: { in: profileIds } } });
  await fixtures.cleanup();
});

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { code: string }).code;

describe("editions", () => {
  test("create, list and update with an optimistic lock, audited", async () => {
    const res = await call("POST", "/challenges/editions", {
      cookie: editor,
      body: body(BASE_YEAR),
    });
    expect(res.status).toBe(201);
    const created = (await res.json()) as ChallengeEditionDto;
    editionIds.push(created.id);
    expect(created).toMatchObject({
      year: BASE_YEAR,
      isActive: false,
      version: 1,
      devotionalCount: 0,
      startsOn: `${BASE_YEAR}-01-13`,
    });
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeEdition.created",
      }),
    ).toHaveLength(1);

    const list = (await (
      await call("GET", "/challenges/editions", { cookie: editor })
    ).json()) as ChallengeEditionListDto;
    expect(list.items.some((item) => item.id === created.id)).toBe(true);

    const updated = await call("PUT", `/challenges/editions/${created.id}`, {
      cookie: editor,
      body: {
        ...body(BASE_YEAR, {
          translations: {
            es: { title: "Efesios", subtitle: "Capítulos 1 al 6" },
          },
        }),
        version: 1,
      },
    });
    expect(updated.status).toBe(200);
    expect(((await updated.json()) as ChallengeEditionDto).version).toBe(2);

    const stale = await call("PUT", `/challenges/editions/${created.id}`, {
      cookie: editor,
      body: { ...body(BASE_YEAR), version: 1 },
    });
    expect(stale.status).toBe(409);
    expect(await codeOf(stale)).toBe("stale_version");
  });

  test("release settings default to daily at 6 and can be chosen", async () => {
    const defaults = await createEdition(BASE_YEAR + 20);
    expect(defaults).toMatchObject({ releaseMode: "DAILY", releaseHour: 6 });
    const chosen = await createEdition(BASE_YEAR + 21, {
      releaseMode: "ALL_AT_START",
      releaseHour: 0,
    });
    expect(chosen).toMatchObject({
      releaseMode: "ALL_AT_START",
      releaseHour: 0,
    });
    const invalid = await call("POST", "/challenges/editions", {
      cookie: editor,
      body: body(BASE_YEAR + 22, { releaseHour: 24 }),
    });
    expect(invalid.status).toBe(400);
  });

  test("the status is live, paused, draft or finished, and the first activation is kept", async () => {
    const edition = await createEdition(BASE_YEAR + 23);
    expect(edition.status).toBe("draft");
    const activate = (editionId: string | null) =>
      call("PUT", "/challenges/active-edition", {
        cookie: admin,
        body: { editionId },
      });
    const statusOf = async (res: Response) =>
      ((await res.json()) as ChallengeEditionListDto).items.find(
        (item) => item.id === edition.id,
      )?.status;
    expect(await statusOf(await activate(edition.id))).toBe("live");
    const row = await db.challengeEdition.findUniqueOrThrow({
      where: { id: edition.id },
    });
    expect(row.firstActivatedAt).not.toBeNull();
    expect(await statusOf(await activate(null))).toBe("paused");
    await activate(edition.id);
    const again = await db.challengeEdition.findUniqueOrThrow({
      where: { id: edition.id },
    });
    expect(again.firstActivatedAt).toEqual(row.firstActivatedAt);
    await activate(null);

    const ended = await createEdition(PAST_YEAR);
    expect(ended.status).toBe("finished");
  });

  test("extending moves the end later, audited; never earlier or on the same day", async () => {
    const edition = await createEdition(BASE_YEAR + 24);
    const extend = (endsOn: string, version: number) =>
      call("POST", `/challenges/editions/${edition.id}/extend`, {
        cookie: editor,
        body: { endsOn, version },
      });

    const same = await extend(edition.endsOn, 1);
    expect(same.status).toBe(422);
    expect(await codeOf(same)).toBe("end_not_later");
    expect((await extend(`${BASE_YEAR + 24}-01-01`, 1)).status).toBe(422);

    const res = await extend(`${BASE_YEAR + 24}-02-10`, 1);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      endsOn: `${BASE_YEAR + 24}-02-10`,
      startsOn: `${BASE_YEAR + 24}-01-13`,
      version: 2,
    });
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeEdition.extended",
      }),
    ).toHaveLength(1);

    const stale = await extend(`${BASE_YEAR + 24}-03-10`, 1);
    expect(stale.status).toBe(409);
    expect(await codeOf(stale)).toBe("stale_version");
    expect(
      (
        await call(
          "POST",
          `/challenges/editions/${crypto.randomUUID()}/extend`,
          {
            cookie: editor,
            body: { endsOn: "2090-01-01", version: 1 },
          },
        )
      ).status,
    ).toBe(404);
  });

  test("a year can only have one edition", async () => {
    const res = await call("POST", "/challenges/editions", {
      cookie: editor,
      body: body(BASE_YEAR),
    });
    expect(res.status).toBe(409);
    expect(await codeOf(res)).toBe("edition_year_taken");
  });

  test("the default language is required", async () => {
    const res = await call("POST", "/challenges/editions", {
      cookie: editor,
      body: body(BASE_YEAR + 100, { translations: { en: { title: "x" } } }),
    });
    expect(res.status).toBe(400);
  });

  test("only `publish` activates, and one edition is active at a time", async () => {
    const first = await createEdition(BASE_YEAR + 1);
    const second = await createEdition(BASE_YEAR + 2);

    const denied = await call("PUT", "/challenges/active-edition", {
      cookie: editor,
      body: { editionId: first.id },
    });
    expect(denied.status).toBe(403);

    await call("PUT", "/challenges/active-edition", {
      cookie: admin,
      body: { editionId: first.id },
    });
    const res = await call("PUT", "/challenges/active-edition", {
      cookie: admin,
      body: { editionId: second.id },
    });
    expect(res.status).toBe(200);
    const active = ((await res.json()) as ChallengeEditionListDto).items.filter(
      (item) => item.isActive,
    );
    expect(active.map((item) => item.id)).toEqual([second.id]);
    expect(
      await auditRowsOf({
        requestId: requestIdOf(res),
        action: "challengeEdition.deactivated",
      }),
    ).toHaveLength(1);

    const none = await call("PUT", "/challenges/active-edition", {
      cookie: admin,
      body: { editionId: null },
    });
    expect(
      ((await none.json()) as ChallengeEditionListDto).items.some(
        (item) => item.isActive,
      ),
    ).toBe(false);
  });

  test("an edition with devotionals cannot be deleted", async () => {
    const edition = await createEdition(BASE_YEAR + 3);
    await createDevotional(edition.id, "Uno");
    const res = await call("DELETE", `/challenges/editions/${edition.id}`, {
      cookie: editor,
    });
    expect(res.status).toBe(409);
    expect(await codeOf(res)).toBe("edition_in_use");

    const empty = await createEdition(BASE_YEAR + 4);
    const deleted = await call("DELETE", `/challenges/editions/${empty.id}`, {
      cookie: editor,
    });
    expect(deleted.status).toBe(204);
  });
});

describe("devotionals", () => {
  test("a new devotional is a draft with its title and the next day", async () => {
    const edition = await createEdition(BASE_YEAR + 5);
    await createDevotional(edition.id, "Primero");
    const second = await createDevotional(edition.id, "Segundo");
    const res = await call(
      "GET",
      `/challenges/devotionals?editionId=${edition.id}`,
      { cookie: editor },
    );
    const { items } = (await res.json()) as ChallengeDevotionalListDto;
    expect(items.map((item) => [item.title, item.day])).toEqual([
      ["Primero", 1],
      ["Segundo", 2],
    ]);
    expect(items.find((item) => item.id === second)?.working?.state).toBe(
      "draft",
    );
  });

  test("publishing checks the author role and the day of the edition", async () => {
    const edition = await createEdition(BASE_YEAR + 6);
    const first = await createDevotional(edition.id, "A");
    const second = await createDevotional(edition.id, "B");

    const stranger = await db.personProfile.create({
      data: { organizationId, name: `Sin rol ${RUN}` },
    });
    profileIds.push(stranger.id);
    const invalid = await saveAndPublish(
      first,
      fullSnapshot(`a-${RUN}`, 1, stranger.id),
    );
    expect(invalid.status).toBe(400);
    expect(await codeOf(invalid)).toBe("invalid_author");

    expect(
      (await saveAndPublish(first, fullSnapshot(`a-${RUN}`, 1))).status,
    ).toBe(200);
    const taken = await saveAndPublish(second, fullSnapshot(`b-${RUN}`, 1));
    expect(taken.status).toBe(409);
    expect(await codeOf(taken)).toBe("day_taken");
    expect(
      (await saveAndPublish(second, fullSnapshot(`b-${RUN}`, 2))).status,
    ).toBe(200);
    expect(
      (await db.challengeDevotional.findUniqueOrThrow({ where: { id: first } }))
        .firstLiveAt,
    ).not.toBeNull();
  });

  test("a live devotional cannot be deleted; a draft can", async () => {
    const edition = await createEdition(BASE_YEAR + 7);
    const live = await createDevotional(edition.id, "Vivo");
    expect(
      (await saveAndPublish(live, fullSnapshot(`vivo-${RUN}`, 1))).status,
    ).toBe(200);
    const refused = await call("DELETE", `/challenges/devotionals/${live}`, {
      cookie: editor,
    });
    expect(refused.status).toBe(409);
    expect(await codeOf(refused)).toBe("devotional_live");

    const draft = await createDevotional(edition.id, "Borrador");
    expect(
      (
        await call("DELETE", `/challenges/devotionals/${draft}`, {
          cookie: editor,
        })
      ).status,
    ).toBe(204);
  });

  test("one devotional comes with its edition, kind and release moment", async () => {
    const edition = await createEdition(BASE_YEAR + 29, { releaseHour: 6 });
    const quiz = await createDevotional(edition.id, "Preguntas", "quiz");
    const res = await call("GET", `/challenges/devotionals/${quiz}`, {
      cookie: editor,
    });
    expect(res.status).toBe(200);
    const item = (await res.json()) as ChallengeDevotionalListItemDto;
    expect([item.editionId, item.kind, item.day, item.releaseAt]).toEqual([
      edition.id,
      "quiz",
      1,
      `${BASE_YEAR + 29}-01-13T09:00:00.000Z`,
    ]);
    const missing = await call(
      "GET",
      `/challenges/devotionals/${crypto.randomUUID()}`,
      { cookie: editor },
    );
    expect(missing.status).toBe(404);
  });

  test("a quiz takes a day of its own and the list says what it is and when it is released", async () => {
    const edition = await createEdition(BASE_YEAR + 25, {
      releaseHour: 6,
    });
    const article = await createDevotional(edition.id, "Lectura");
    const quiz = await createDevotional(edition.id, "Preguntas", "quiz");
    const res = await call(
      "GET",
      `/challenges/devotionals?editionId=${edition.id}`,
      { cookie: editor },
    );
    const { items } = (await res.json()) as ChallengeDevotionalListDto;
    expect(
      items.map((item) => [item.id, item.kind, item.day, item.releaseAt]),
    ).toEqual([
      [article, "article", 1, `${BASE_YEAR + 25}-01-13T09:00:00.000Z`],
      [quiz, "quiz", 2, `${BASE_YEAR + 25}-01-14T09:00:00.000Z`],
    ]);
  });

  test("a quiz needs its questions and can only be linked to an article of its edition", async () => {
    const edition = await createEdition(BASE_YEAR + 26);
    const other = await createEdition(BASE_YEAR + 27);
    const article = await createDevotional(edition.id, "Lectura");
    const foreign = await createDevotional(other.id, "Ajena");
    const quiz = await createDevotional(edition.id, "Preguntas", "quiz");
    const second = await createDevotional(edition.id, "Otras", "quiz");
    expect(
      (await saveAndPublish(article, fullSnapshot(`art-${RUN}`, 1))).status,
    ).toBe(200);
    expect(
      (await saveAndPublish(foreign, fullSnapshot(`ext-${RUN}`, 1))).status,
    ).toBe(200);

    const withoutQuestions = await saveAndPublish(quiz, {
      ...quizSnapshot(`q-${RUN}`, 2),
      translations: { es: { title: "Sin preguntas", slug: `q-${RUN}` } },
    });
    expect(withoutQuestions.status).toBe(400);

    const toForeign = await saveAndPublish(
      quiz,
      quizSnapshot(`q-${RUN}`, 2, foreign),
    );
    expect(toForeign.status).toBe(400);
    expect(await codeOf(toForeign)).toBe("invalid_linked_devotional");

    expect(
      (await saveAndPublish(quiz, quizSnapshot(`q-${RUN}`, 2, article))).status,
    ).toBe(200);

    const toQuiz = await saveAndPublish(
      second,
      quizSnapshot(`q2-${RUN}`, 3, quiz),
    );
    expect(toQuiz.status).toBe(400);
    expect(await codeOf(toQuiz)).toBe("invalid_linked_devotional");
  });

  test("an article still needs a body, and an old snapshot with publishAt stays valid", async () => {
    const edition = await createEdition(BASE_YEAR + 28);
    const id = await createDevotional(edition.id, "Sin cuerpo");
    const noBody = await saveAndPublish(id, {
      ...fullSnapshot(`nb-${RUN}`, 1),
      translations: { es: { title: "Sin cuerpo", slug: `nb-${RUN}` } },
    });
    expect(noBody.status).toBe(400);
    const legacy = await saveAndPublish(id, {
      ...fullSnapshot(`nb-${RUN}`, 1),
      publishAt: new Date().toISOString(),
    });
    expect(legacy.status).toBe(200);
  });
});
