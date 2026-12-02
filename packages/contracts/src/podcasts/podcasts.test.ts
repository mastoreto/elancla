import { describe, expect, test } from "bun:test";
import { createEpisodeBody, episodeLinksBody } from "./podcastEpisodeDto";
import { podcastEpisodeSnapshot } from "./podcastEpisodeSnapshot";
import { upsertPodcastShowBody } from "./podcastShowDto";

const ID = "0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b";
const OTHER_ID = "0190a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c";

const episode = (overrides: Record<string, unknown> = {}) => ({
  translations: { es: { title: "Episodio uno" } },
  publishedOn: "2026-03-08",
  ...overrides,
});

describe("podcastEpisodeSnapshot", () => {
  test("accepts the minimum and fills the defaults", () => {
    const parsed = podcastEpisodeSnapshot.parse(episode());
    expect(parsed.guests).toEqual([]);
    expect(parsed.season).toBeUndefined();
  });

  test("has no slug: an episode has no page of its own", () => {
    const result = podcastEpisodeSnapshot.safeParse(
      episode({ translations: { es: { title: "Uno", slug: "uno" } } }),
    );
    expect(result.success).toBe(false);
  });

  test("drops an empty description", () => {
    const parsed = podcastEpisodeSnapshot.parse(
      episode({ translations: { es: { title: "Uno", description: "  " } } }),
    );
    expect(parsed.translations.es?.description).toBeUndefined();
  });

  test.each([
    { name: "no language", overrides: { translations: {} } },
    { name: "a bad date", overrides: { publishedOn: "2026-13-40" } },
    {
      name: "a title over 140",
      overrides: { translations: { es: { title: "x".repeat(141) } } },
    },
    {
      name: "a description over 2000",
      overrides: {
        translations: { es: { title: "Uno", description: "x".repeat(2001) } },
      },
    },
    {
      name: "more than 6 guests",
      overrides: {
        guests: Array.from({ length: 7 }, (_, i) => `Invitado ${i}`),
      },
    },
    { name: "a guest over 80", overrides: { guests: ["x".repeat(81)] } },
    { name: "season 0", overrides: { season: 0 } },
    { name: "a bad cover id", overrides: { coverMediaId: "nope" } },
    { name: "an unknown key", overrides: { featured: true } },
  ])("rejects $name", ({ overrides }) => {
    expect(podcastEpisodeSnapshot.safeParse(episode(overrides)).success).toBe(
      false,
    );
  });

  test("accepts season, number, guests and cover", () => {
    const result = podcastEpisodeSnapshot.safeParse(
      episode({
        season: 1,
        number: 2,
        guests: ["Ana", "Luis"],
        coverMediaId: ID,
      }),
    );
    expect(result.success).toBe(true);
  });
});

describe("createEpisodeBody", () => {
  test("video is optional", () => {
    expect(createEpisodeBody.safeParse({ showId: ID }).success).toBe(true);
    expect(
      createEpisodeBody.safeParse({ showId: ID, video: "dQw4w9WgXcQ" }).success,
    ).toBe(true);
  });

  test("needs a show id", () => {
    expect(createEpisodeBody.safeParse({ video: "dQw4w9WgXcQ" }).success).toBe(
      false,
    );
  });
});

describe("episodeLinksBody", () => {
  test("accepts https links of Spotify and Apple Podcasts", () => {
    const result = episodeLinksBody.safeParse({
      links: [
        { platform: "spotify", url: "https://open.spotify.com/episode/abc" },
        {
          platform: "apple_podcasts",
          url: "https://podcasts.apple.com/ar/podcast/x/id1?i=2",
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  test("an empty list removes the manual links", () => {
    expect(episodeLinksBody.safeParse({ links: [] }).success).toBe(true);
  });

  test.each([
    {
      name: "a foreign host",
      link: { platform: "spotify", url: "https://evil.example/episode/abc" },
    },
    {
      name: "a lookalike host",
      link: {
        platform: "spotify",
        url: "https://open.spotify.com.evil.example/x",
      },
    },
    {
      name: "the host of the other platform",
      link: { platform: "spotify", url: "https://podcasts.apple.com/x" },
    },
    {
      name: "http",
      link: { platform: "spotify", url: "http://open.spotify.com/episode/abc" },
    },
    {
      name: "javascript:",
      link: { platform: "spotify", url: "javascript:alert(1)" },
    },
    { name: "not a URL", link: { platform: "spotify", url: "open.spotify" } },
    {
      name: "youtube (it has an adapter)",
      link: { platform: "youtube", url: "https://www.youtube.com/watch?v=x" },
    },
  ])("rejects $name", ({ link }) => {
    expect(episodeLinksBody.safeParse({ links: [link] }).success).toBe(false);
  });

  test("rejects the same platform twice", () => {
    const link = {
      platform: "spotify",
      url: "https://open.spotify.com/episode/abc",
    };
    expect(episodeLinksBody.safeParse({ links: [link, link] }).success).toBe(
      false,
    );
  });
});

describe("upsertPodcastShowBody", () => {
  const show = (overrides: Record<string, unknown> = {}) => ({
    translations: { es: { name: "Voces", slug: "voces", description: null } },
    ...overrides,
  });

  test("fills the defaults", () => {
    const parsed = upsertPodcastShowBody.parse(show());
    expect(parsed.hostIds).toEqual([]);
    expect(parsed.coverMediaId).toBeNull();
    expect(parsed.order).toBe(0);
  });

  test.each([
    { name: "no language", overrides: { translations: {} } },
    {
      name: "a name over 80",
      overrides: {
        translations: {
          es: { name: "x".repeat(81), slug: "voces", description: null },
        },
      },
    },
    {
      name: "a description over 1000",
      overrides: {
        translations: {
          es: { name: "Voces", slug: "voces", description: "x".repeat(1001) },
        },
      },
    },
    {
      name: "a bad slug",
      overrides: {
        translations: {
          es: { name: "Voces", slug: "Voces!", description: null },
        },
      },
    },
    { name: "a repeated host", overrides: { hostIds: [ID, ID] } },
  ])("rejects $name", ({ overrides }) => {
    expect(upsertPodcastShowBody.safeParse(show(overrides)).success).toBe(
      false,
    );
  });

  test("accepts hosts", () => {
    expect(
      upsertPodcastShowBody.safeParse(show({ hostIds: [ID, OTHER_ID] }))
        .success,
    ).toBe(true);
  });
});
