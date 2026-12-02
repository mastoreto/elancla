import { describe, expect, test } from "bun:test";
import { canCreateEpisode, toCreateEpisodeBody } from "./episodeCreation";

const SHOW = "11111111-1111-4111-8111-111111111111";

describe("toCreateEpisodeBody", () => {
  test("without a video it carries only the show", () => {
    expect(toCreateEpisodeBody(SHOW, "   ")).toEqual({ showId: SHOW });
  });

  test("with a video it carries it trimmed", () => {
    expect(toCreateEpisodeBody(SHOW, " abc123 ")).toEqual({ showId: SHOW, video: "abc123" });
  });
});

describe("canCreateEpisode", () => {
  test("needs a show", () => {
    expect(canCreateEpisode({ showId: "", videoInput: "", preview: null })).toBe(false);
  });

  test("a show alone is enough for an episode without video", () => {
    expect(canCreateEpisode({ showId: SHOW, videoInput: "", preview: null })).toBe(true);
  });

  test("a pasted video must be looked up first", () => {
    expect(canCreateEpisode({ showId: SHOW, videoInput: "abc", preview: null })).toBe(false);
  });

  test("a video already linked cannot be created again", () => {
    const linked = { alreadyLinked: true };
    expect(canCreateEpisode({ showId: SHOW, videoInput: "abc", preview: linked })).toBe(false);
    const free = { alreadyLinked: false };
    expect(canCreateEpisode({ showId: SHOW, videoInput: "abc", preview: free })).toBe(true);
  });
});
