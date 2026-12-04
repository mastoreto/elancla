import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  PUBLIC_ANNOUNCEMENTS_MAX_COUNT,
  type PublicAnnouncementsDto,
  publicAnnouncementsDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import {
  type AnnouncementWorld,
  createAnnouncementWorld,
} from "../../../test/support/announcementWorld";
import { createApiCaller } from "../../../test/support/apiCaller";
import { createFixtures } from "../../../test/support/fixtures";
import { PUBLIC_LIVE_CACHE_CONTROL } from "./public.routes";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);
const NOW = new Date();

let world: AnnouncementWorld;
let crowded: AnnouncementWorld;
const ids: Record<string, string> = {};

const auth = (of: AnnouncementWorld = world) => ({
  Authorization: `Bearer ${of.key}`,
});
const get = (query = "", of: AnnouncementWorld = world) =>
  call("GET", `/public/v1/${of.slug}/announcements${query}`, {
    headers: auth(of),
  });
const announcementsOf = async (
  query = "",
  of: AnnouncementWorld = world,
): Promise<PublicAnnouncementsDto> => {
  const res = await get(query, of);
  expect(res.status).toBe(200);
  return publicAnnouncementsDto.parse(await res.json());
};
const titlesOf = ({ announcements }: PublicAnnouncementsDto): string[] =>
  announcements.map(({ title }) => title);

beforeAll(async () => {
  world = await createAnnouncementWorld(fixtures, NOW);
  const image = await world.createImage();
  const only = (title: string) => ({ es: { title, body: `Texto ${title}` } });

  ids.low = await world.createAnnouncement({
    translations: only("Baja"),
    priority: 10,
  });
  ids.high = await world.createAnnouncement({
    translations: {
      es: {
        title: "Alta",
        body: "Texto alta",
        buttonLabel: "Ver horarios",
      },
      en: { title: "High", body: "High text", buttonLabel: "See times" },
    },
    priority: 90,
    linkUrl: "/calendario-anual",
    imageMediaId: image,
  });
  ids.tieOlder = await world.createAnnouncement({
    translations: only("Empate viejo"),
    priority: 50,
    startsInDays: -5,
  });
  ids.tieNewer = await world.createAnnouncement({
    translations: only("Empate nuevo"),
    priority: 50,
    startsInDays: -2,
  });
  ids.spanishOnly = await world.createAnnouncement({
    translations: only("Solo español"),
    priority: 30,
  });
  ids.englishOnly = await world.createAnnouncement({
    translations: { en: { title: "English only", body: "" } },
    priority: 99,
  });

  await world.createAnnouncement({
    translations: only("Borrador"),
    state: "DRAFT",
    priority: 100,
  });
  await world.createAnnouncement({
    translations: only("En revisión"),
    state: "IN_REVIEW",
    priority: 100,
  });
  await world.createAnnouncement({
    translations: only("Pausado"),
    state: "PAUSED",
    priority: 100,
  });
  await world.createAnnouncement({
    translations: only("Programado"),
    startsInDays: 2,
    endsInDays: 9,
    priority: 100,
  });
  await world.createAnnouncement({
    translations: only("Vencido"),
    startsInDays: -9,
    endsInDays: -2,
    priority: 100,
  });

  crowded = await createAnnouncementWorld(fixtures, NOW);
  for (let index = 0; index < PUBLIC_ANNOUNCEMENTS_MAX_COUNT + 2; index += 1) {
    await crowded.createAnnouncement({
      translations: { es: { title: `Aviso ${index}`, body: "" } },
      priority: index,
    });
  }
});

afterAll(async () => {
  for (const { organizationId } of [world, crowded]) {
    await db.mediaFile.deleteMany({ where: { organizationId } });
  }
  await fixtures.cleanup();
});

describe("GET /public/v1/:churchSlug/announcements", () => {
  test("needs the site key of the church", async () => {
    const res = await call("GET", `/public/v1/${world.slug}/announcements`);
    expect(res.status).toBe(401);
    const other = await call("GET", "/public/v1/other-church/announcements", {
      headers: auth(),
    });
    expect(other.status).toBe(401);
  });

  test("rejects a locale that is not valid", async () => {
    expect((await get("?locale=not_a_locale")).status).toBe(400);
  });

  test("serves with the short public cache header", async () => {
    const res = await get();
    expect(res.headers.get("Cache-Control")).toBe(PUBLIC_LIVE_CACHE_CONTROL);
  });

  test("a draft, one in review, a paused, a scheduled and an expired one are not served", async () => {
    const titles = titlesOf(await announcementsOf("?locale=es"));
    for (const hidden of [
      "Borrador",
      "En revisión",
      "Pausado",
      "Programado",
      "Vencido",
    ]) {
      expect(titles).not.toContain(hidden);
    }
  });

  test("serves the current ones by priority, then the one that started first", async () => {
    expect(titlesOf(await announcementsOf("?locale=es"))).toEqual([
      "Alta",
      "Empate viejo",
      "Empate nuevo",
      "Solo español",
      "Baja",
    ]);
  });

  test("an announcement with no translation to serve is omitted", async () => {
    const titles = titlesOf(await announcementsOf("?locale=es"));
    expect(titles).not.toContain("English only");
  });

  test("serves the requested language and falls back to the default one", async () => {
    const english = await announcementsOf("?locale=en");
    const high = english.announcements.find(({ id }) => id === ids.high);
    expect(high).toMatchObject({
      title: "High",
      body: "High text",
      button: { label: "See times", href: "/calendario-anual" },
    });
    // The Spanish-only announcements come in the default language.
    expect(titlesOf(english)).toContain("Solo español");
  });

  test("builds the button and the image variants of the announcement", async () => {
    const { announcements } = await announcementsOf("?locale=es");
    const high = announcements.find(({ id }) => id === ids.high);
    expect(high?.button).toEqual({
      label: "Ver horarios",
      href: "/calendario-anual",
    });
    expect(high?.image).toHaveLength(1);
    expect(high?.image?.[0]).toMatchObject({ width: 1280, height: 720 });
    expect(high?.image?.[0]?.url).toEndWith("/1280.webp");
    expect(typeof high?.endsAt).toBe("string");

    const low = announcements.find(({ id }) => id === ids.low);
    expect(low?.button).toBeUndefined();
    expect(low?.image).toBeUndefined();
  });

  test("an image that is not ready is left out, the announcement stays", async () => {
    const pending = await world.createImage();
    await db.mediaFile.update({
      where: { id: pending },
      data: { status: "pending" },
    });
    const id = await world.createAnnouncement({
      translations: { es: { title: "Sin imagen lista", body: "" } },
      imageMediaId: pending,
      priority: 95,
    });
    const found = (await announcementsOf("?locale=es")).announcements.find(
      (entry) => entry.id === id,
    );
    expect(found).toBeDefined();
    expect(found?.image).toBeUndefined();
  });

  test("serves at most five, the most important", async () => {
    const { announcements } = await announcementsOf("", crowded);
    expect(announcements).toHaveLength(PUBLIC_ANNOUNCEMENTS_MAX_COUNT);
    expect(announcements.map(({ title }) => title)).toEqual([
      "Aviso 6",
      "Aviso 5",
      "Aviso 4",
      "Aviso 3",
      "Aviso 2",
    ]);
  });

  test("another church's announcements never show up", async () => {
    const { announcements } = await announcementsOf("", crowded);
    expect(titlesOf({ announcements })).not.toContain("Alta");
  });

  test("a church with none answers an empty list", async () => {
    const empty = await createAnnouncementWorld(fixtures, NOW);
    expect(await announcementsOf("", empty)).toEqual({ announcements: [] });
  });
});
