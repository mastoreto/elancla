import { describe, expect, test } from "bun:test";
import { buildPodcastEpisodeEntries } from "./buildPodcastEpisodeEntries";

describe("buildPodcastEpisodeEntries", () => {
  test("pairs each published revision with its show and links, and drops an episode with no show", () => {
    const link = {
      platform: "SPOTIFY" as const,
      externalId: "x",
      url: "https://open.spotify.com/episode/x",
      thumbnailUrl: null,
      durationSeconds: null,
    };
    const entries = buildPodcastEpisodeEntries(
      [
        { entityId: "e1", snapshot: { publishedOn: "2026-01-01" } },
        { entityId: "ghost", snapshot: {} },
      ],
      new Map([["e1", "s1"]]),
      new Map([["e1", [link]]]),
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      episodeId: "e1",
      showId: "s1",
      links: [link],
    });
  });
});
