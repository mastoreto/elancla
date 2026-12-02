import { describe, expect, test } from "bun:test";
import type { PodcastEpisodeListItemDto, RevisionSummaryDto } from "@ancla/contracts";
import { filterEpisodes, NO_EPISODE_FILTERS } from "./filterEpisodes";

const SHOW_A = "11111111-1111-4111-8111-111111111111";
const SHOW_B = "22222222-2222-4222-8222-222222222222";
const ID = "33333333-3333-4333-8333-333333333333";

function revision(state: RevisionSummaryDto["state"]): RevisionSummaryDto {
  return {
    id: ID,
    number: 1,
    state,
    author: { id: ID, name: "Ana" },
    reviewer: null,
    comment: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    submittedAt: null,
    decidedAt: null,
    publishedAt: null,
  };
}

function episode(
  overrides: Partial<PodcastEpisodeListItemDto> & { title: string },
): PodcastEpisodeListItemDto {
  return {
    id: ID,
    show: { id: SHOW_A, name: "Café con fe" },
    season: null,
    number: null,
    publishedOn: null,
    live: null,
    working: null,
    links: [],
    ...overrides,
  };
}

const episodes = [
  episode({ title: "Gracia y verdad", live: revision("published") }),
  episode({ title: "Esperanza", show: { id: SHOW_B, name: "Raíces" }, working: revision("draft") }),
  episode({ title: "Oración", working: revision("in_review"), live: revision("published") }),
];

describe("filterEpisodes", () => {
  test("no filter keeps every episode", () => {
    expect(filterEpisodes(episodes, NO_EPISODE_FILTERS)).toHaveLength(3);
  });

  test("searches the title and the show name, ignoring case", () => {
    const search = (text: string) =>
      filterEpisodes(episodes, { ...NO_EPISODE_FILTERS, search: text }).map((item) => item.title);
    expect(search("  GRACIA ")).toEqual(["Gracia y verdad"]);
    expect(search("raíces")).toEqual(["Esperanza"]);
  });

  test("filters by show", () => {
    const result = filterEpisodes(episodes, { ...NO_EPISODE_FILTERS, showId: SHOW_B });
    expect(result.map((item) => item.title)).toEqual(["Esperanza"]);
  });

  test("filters by the state the list shows: the working version wins over the live one", () => {
    const inReview = filterEpisodes(episodes, { ...NO_EPISODE_FILTERS, status: "in_review" });
    expect(inReview.map((item) => item.title)).toEqual(["Oración"]);
    const published = filterEpisodes(episodes, { ...NO_EPISODE_FILTERS, status: "published" });
    expect(published.map((item) => item.title)).toEqual(["Gracia y verdad"]);
  });

  test("an episode with no revision counts as a draft", () => {
    const blank = [episode({ title: "Sin nada" })];
    expect(filterEpisodes(blank, { ...NO_EPISODE_FILTERS, status: "draft" })).toHaveLength(1);
  });
});
