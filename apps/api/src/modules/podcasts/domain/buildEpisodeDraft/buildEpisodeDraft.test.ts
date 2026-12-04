import { describe, expect, test } from "bun:test";
import type { VideoInfo } from "../../../../core/platforms";
import { buildEpisodeDraft } from "./buildEpisodeDraft";

const video: VideoInfo = {
  id: "abcdefghijk",
  title: "Episodio uno",
  description: "De qué trata",
  thumbnailUrl: null,
  durationSeconds: 60,
  publishedAt: "2026-03-01T02:30:00Z",
  viewCount: 5,
};

describe("buildEpisodeDraft", () => {
  test("preloads the default language and the date in the church's time zone", () => {
    expect(
      buildEpisodeDraft({
        video,
        locale: "es",
        timezone: "America/Argentina/Buenos_Aires",
      }),
    ).toEqual({
      translations: {
        es: { title: "Episodio uno", description: "De qué trata" },
      },
      publishedOn: "2026-02-28",
      guests: [],
    });
  });

  test("cuts the title and drops an empty description", () => {
    const draft = buildEpisodeDraft({
      video: { ...video, title: "x".repeat(300), description: "  " },
      locale: "es",
      timezone: "UTC",
    });
    expect(draft.translations.es?.title).toHaveLength(140);
    expect(draft.translations.es?.description).toBeUndefined();
  });
});
