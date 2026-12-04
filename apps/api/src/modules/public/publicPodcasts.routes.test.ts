import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  type PublicPodcastIndexDto,
  type PublicPodcastShowDto,
  publicPodcastIndexDto,
  publicPodcastShowDto,
} from "@ancla/contracts";
import { db } from "@ancla/db";
import { createApiCaller } from "../../../test/support/apiCaller";
import { createFixtures } from "../../../test/support/fixtures";
import {
  createPodcastWorld,
  type PodcastWorld,
} from "../../../test/support/podcastWorld";
import { PUBLIC_CACHE_CONTROL } from "./public.routes";

const fixtures = createFixtures();
const call = createApiCaller(fixtures);

const UUID_PATTERN =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

let world: PodcastWorld;

const auth = () => ({ Authorization: `Bearer ${world.key}` });
const get = (path: string, query = "") =>
  call("GET", `/public/v1/${world.slug}/podcasts${path}${query}`, {
    headers: auth(),
  });
const indexOf = async (query = ""): Promise<PublicPodcastIndexDto> => {
  const res = await get("", query);
  expect(res.status).toBe(200);
  return publicPodcastIndexDto.parse(await res.json());
};
const showOf = async (
  slug: string,
  query = "",
): Promise<PublicPodcastShowDto> => {
  const res = await get(`/${slug}`, query);
  expect(res.status).toBe(200);
  return publicPodcastShowDto.parse(await res.json());
};

/** Keys and values that would leak an internal id (the YouTube `videoId` is external, not one). */
function findLeaks(value: unknown, path = "$"): string[] {
  if (typeof value === "string") return UUID_PATTERN.test(value) ? [path] : [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => findLeaks(item, `${path}[${index}]`));
  }
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) => {
    // Public file URLs carry the file's key by design; they are addresses, not ids.
    if (key === "url") return [];
    const own =
      /^id$|Id$/.test(key) && key !== "videoId" ? [`${path}.${key}`] : [];
    return [...own, ...findLeaks(child, `${path}.${key}`)];
  });
}

beforeAll(async () => {
  world = await createPodcastWorld(fixtures);
  const cover = await world.createCover();
  const main = await world.createShow({
    slugs: { es: "dialogos", en: "dialogues" },
    hostIds: [world.hostId, world.secondHostId],
    coverMediaId: cover,
  });
  const spanishOnly = await world.createShow({
    slugs: { es: "solo-es" },
    order: 1,
  });
  const onlyDrafts = await world.createShow({
    slugs: { es: "borradores" },
    order: 2,
  });
  await world.createShow({
    slugs: { es: "borrado" },
    order: 3,
    deletedAt: new Date(),
  });

  await world.createEpisode({
    showId: main,
    titles: { es: "Uno", en: "One" },
    publishedOn: "2026-03-01",
    season: 1,
    number: 1,
    guests: ["Invitado Uno"],
    description: "De qué trata",
    youtube: { videoId: "vidPodcast1" },
    spotify: "spot1",
    apple: "apple1",
  });
  await world.createEpisode({
    showId: main,
    titles: { es: "Dos" },
    publishedOn: "2026-03-08",
    season: 1,
    number: 2,
    coverMediaId: cover,
    youtube: { videoId: "vidPodcast2", thumbnailUrl: null },
  });
  await world.createEpisode({
    showId: main,
    titles: { es: "Solo audio" },
    publishedOn: "2026-02-01",
    spotify: "spot3",
  });
  await world.createEpisode({
    showId: main,
    titles: { es: "Borrador" },
    publishedOn: "2026-04-01",
    state: "DRAFT",
    youtube: { videoId: "vidPodcast4" },
  });
  await world.createEpisode({
    showId: main,
    titles: { es: "Pausado" },
    publishedOn: "2026-04-02",
    state: "PAUSED",
  });
  await world.createEpisode({
    showId: spanishOnly,
    titles: { es: "Otro programa" },
    publishedOn: "2026-01-01",
  });
  await world.createEpisode({
    showId: onlyDrafts,
    titles: { es: "Aún no" },
    publishedOn: "2026-01-02",
    state: "DRAFT",
  });
});

afterAll(async () => {
  await db.platformLink.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await db.mediaFile.deleteMany({
    where: { organizationId: world.organizationId },
  });
  await fixtures.cleanup();
});

describe("GET /public/v1/:churchSlug/podcasts", () => {
  test("needs the site key of the church", async () => {
    const res = await call("GET", `/public/v1/${world.slug}/podcasts`);
    expect(res.status).toBe(401);
    const other = await call("GET", "/public/v1/other-church/podcasts", {
      headers: auth(),
    });
    expect(other.status).toBe(401);
  });

  test("lists only shows with a published episode, in the CRM order, with the public cache header", async () => {
    const res = await get("");
    expect(res.headers.get("Cache-Control")).toBe(PUBLIC_CACHE_CONTROL);
    const index = publicPodcastIndexDto.parse(await res.json());
    expect(index.locale).toBe("es");
    // The deleted show and the show with only drafts are absent; a paused episode does not count.
    expect(index.shows.map(({ slug }) => slug)).toEqual([
      "dialogos",
      "solo-es",
    ]);
    expect(index.shows[0]).toMatchObject({
      name: "Programa dialogos",
      locale: "es",
      episodeCount: 3,
      hosts: [{ name: "Abel Anfitrión" }, { name: "Marta Conductora" }],
    });
    expect(index.shows[0]?.cover?.kind).toBe("image");
    expect(index.shows[1]?.cover).toBeNull();
  });

  test("serves the requested language and falls back to the default one", async () => {
    const english = await indexOf("?locale=en");
    expect(english.locale).toBe("en");
    expect(english.shows.map(({ slug, locale }) => [slug, locale])).toEqual([
      ["dialogues", "en"],
      // The show has no English version: it is served in the default language.
      ["solo-es", "es"],
    ]);
    // A language the church does not serve is the default one.
    expect((await indexOf("?locale=pt")).locale).toBe("es");
  });
});

describe("GET /public/v1/:churchSlug/podcasts/:slug", () => {
  test("a draft or paused episode does not come out; the published ones do, newest first", async () => {
    const show = await showOf("dialogos");
    expect(show.episodes.map(({ title }) => title)).toEqual([
      "Dos",
      "Uno",
      "Solo audio",
    ]);
    expect(show.name).toBe("Programa dialogos");
    expect(show.hosts.map(({ name }) => name)).toEqual([
      "Abel Anfitrión",
      "Marta Conductora",
    ]);
  });

  test("each episode carries its YouTube video and its links per platform", async () => {
    const { episodes } = await showOf("dialogos");
    const one = episodes.find(({ title }) => title === "Uno");
    expect(one).toMatchObject({
      description: "De qué trata",
      season: 1,
      number: 1,
      publishedOn: "2026-03-01",
      guests: ["Invitado Uno"],
      videoId: "vidPodcast1",
      durationSeconds: 1800,
      locale: "es",
      links: [
        { platform: "spotify", url: "https://open.spotify.com/episode/spot1" },
        {
          platform: "apple_podcasts",
          url: "https://podcasts.apple.com/ar/podcast/x/id1?i=apple1",
        },
      ],
    });
    expect(one?.cover?.kind).toBe("thumbnail");

    const audioOnly = episodes.find(({ title }) => title === "Solo audio");
    expect(audioOnly).toMatchObject({
      videoId: null,
      durationSeconds: null,
      cover: null,
      season: null,
      number: null,
      description: null,
      links: [
        { platform: "spotify", url: "https://open.spotify.com/episode/spot3" },
      ],
    });
  });

  test("an own cover replaces the thumbnail; the episode shows no view count", async () => {
    const { episodes } = await showOf("dialogos");
    const two = episodes.find(({ title }) => title === "Dos");
    expect(two?.cover?.kind).toBe("image");
    // As a JSON value: the cover URLs carry random uuids that may contain "777".
    expect(JSON.stringify(episodes)).not.toContain(":777");
  });

  test("the episode falls back to the default language; the show is found by a slug of any language", async () => {
    const english = await showOf("dialogues", "?locale=en");
    expect(english.locale).toBe("en");
    expect(english.name).toBe("Programa dialogues");
    expect(
      english.episodes.map(({ title, locale }) => [title, locale]),
    ).toEqual([
      ["Dos", "es"],
      ["One", "en"],
      ["Solo audio", "es"],
    ]);
    expect(english.alternates).toEqual({ es: "dialogos", en: "dialogues" });

    // The Spanish slug asked in English still finds the show.
    expect((await showOf("dialogos", "?locale=en")).locale).toBe("en");
  });

  test("a deleted show, one with only drafts and an unknown slug are the same 404", async () => {
    for (const slug of ["borrado", "borradores", "no-existe"]) {
      expect((await get(`/${slug}`)).status).toBe(404);
    }
  });

  test("no id of any kind leaves through the public API", async () => {
    expect(findLeaks(await indexOf())).toEqual([]);
    expect(findLeaks(await showOf("dialogos"))).toEqual([]);
  });
});
