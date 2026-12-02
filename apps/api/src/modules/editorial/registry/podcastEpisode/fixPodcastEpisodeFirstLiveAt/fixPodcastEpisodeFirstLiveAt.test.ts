import { describe, expect, test } from "bun:test";
import { nextPodcastEpisodeFirstLiveAt } from "./fixPodcastEpisodeFirstLiveAt";

const NOW = new Date("2026-05-10T12:00:00Z");

describe("nextPodcastEpisodeFirstLiveAt", () => {
  test("the first time live it is now", () => {
    expect(nextPodcastEpisodeFirstLiveAt(null, NOW)).toEqual(NOW);
  });

  test("once set it never moves", () => {
    expect(
      nextPodcastEpisodeFirstLiveAt(new Date("2026-01-01T00:00:00Z"), NOW),
    ).toBe(null);
  });
});
