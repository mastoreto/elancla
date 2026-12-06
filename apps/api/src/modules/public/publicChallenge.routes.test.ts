import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type PublicSiteSettingsDto,
  publicChallengeDto,
  publicDevotionalDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import {
  type ChallengeWorld,
  createChallengeWorld,
} from "../../../test/support/challengeWorld";
import { createFixtures } from "../../../test/support/fixtures";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const MS_PER_DAY = 86_400_000;
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * MS_PER_DAY).toISOString();

let world: ChallengeWorld;
let activeId = "";

const get = (path: string, key = world.challengeKey) =>
  call("GET", `/public/v1/${world.slug}${path}`, {
    headers: { Authorization: `Bearer ${key}` },
  });

beforeAll(async () => {
  world = await createChallengeWorld(fixtures);
  const past = await world.createEdition(2025, false);
  const active = await world.createEdition(2026, true);
  activeId = active.id;
  await world.createDevotional({
    editionId: active.id,
    day: 2,
    slug: "volver",
    publishAt: daysFromNow(-1),
  });
  await world.createDevotional({
    editionId: active.id,
    day: 1,
    slug: "gracia",
    publishAt: daysFromNow(-2),
    english: true,
  });
  await world.createDevotional({
    editionId: active.id,
    day: 3,
    slug: "manana",
    publishAt: daysFromNow(2),
  });
  await world.createDevotional({
    editionId: active.id,
    day: 4,
    slug: "pausado",
    publishAt: daysFromNow(-1),
    state: "PAUSED",
  });
  await world.createDevotional({
    editionId: past.id,
    day: 1,
    slug: "viejo",
    publishAt: daysFromNow(-400),
  });
});

afterAll(() => fixtures.cleanup());

describe("challenge public routes (D-60, D-61)", () => {
  test("only a challenge key reads them, and it reads nothing else", async () => {
    expect((await get("/challenge", world.mainKey)).status).toBe(401);
    expect((await get("/settings")).status).toBe(401);
    expect((await get("/posts")).status).toBe(401);
  });

  test("the home lists the active edition's devotionals by day, scheduled ones as next", async () => {
    const res = await get("/challenge");
    expect(res.status).toBe(200);
    const body = publicChallengeDto.parse(await res.json());
    expect(body.edition?.title).toBe("Efesios 2026");
    expect(body.church).toEqual({
      name: "Iglesia de prueba",
      url: "https://iglesia.example",
    });
    expect(
      body.devotionals.map((item) => [item.day, item.state, item.slug]),
    ).toEqual([
      [1, "published", "gracia"],
      [2, "published", "volver"],
      [3, "next", null],
    ]);
    expect(body.devotionals[0]?.author.name).toBe("Stella Hansen");
    expect(body.devotionals[0]?.readingMinutes).toBe(1);
  });

  test("a devotional is served with its neighbors and alternates", async () => {
    const res = await get("/challenge/devotionals/gracia?locale=en");
    expect(res.status).toBe(200);
    const body = publicDevotionalDto.parse(await res.json());
    expect(body.locale).toBe("en");
    expect(body.slug).toBe("gracia-en");
    expect(body.previous).toBeNull();
    expect(body.next?.slug).toBe("volver");
    expect(body.alternates).toEqual([{ locale: "es", slug: "gracia" }]);
    expect(body.author.bio).toBe("Maestra");
  });

  test("scheduled, paused and other editions' devotionals are a 404", async () => {
    for (const slug of ["manana", "pausado", "viejo", "nada"]) {
      expect((await get(`/challenge/devotionals/${slug}`)).status).toBe(404);
    }
  });

  test("without an active edition the home has none and the main site gets no link", async () => {
    const link = async () =>
      (
        (await (
          await get("/settings", world.mainKey)
        ).json()) as PublicSiteSettingsDto
      ).challenge;
    expect(await link()).toBeNull();
    await db.site.update({
      where: {
        organizationId_kind: {
          organizationId: world.organizationId,
          kind: "CHALLENGE",
        },
      },
      data: { url: "https://desafio.example" },
    });
    expect(await link()).toEqual({
      title: "Efesios 2026",
      year: 2026,
      url: "https://desafio.example",
    });

    await db.challengeEdition.update({
      where: { id: activeId },
      data: { isActive: false },
    });
    const body = publicChallengeDto.parse(
      await (await get("/challenge")).json(),
    );
    expect(body.edition).toBeNull();
    expect(body.devotionals).toEqual([]);
    expect(await link()).toBeNull();
  });
});
