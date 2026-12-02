import { describe, expect, test } from "bun:test";
import type { SermonListItemDto } from "@ancla/contracts";
import { filterSermons, NO_SERMON_FILTERS } from "./filterSermons";

const PERSON = {
  id: "0190a0b2-4c1d-7000-8000-0000000000a1",
  name: "Pastor Ana",
};
const SERIES = {
  id: "0190a0b2-4c1d-7000-8000-0000000000b1",
  title: "Romanos",
};
const REVISION = {
  id: "0190a0b2-4c1d-7000-8000-0000000000c1",
  number: 1,
  state: "draft" as const,
  author: PERSON,
  reviewer: null,
  comment: null,
  createdAt: "2030-01-01T10:00:00.000Z",
  submittedAt: null,
  decidedAt: null,
  publishedAt: null,
};

function sermon(patch: Partial<SermonListItemDto>): SermonListItemDto {
  return {
    id: "0190a0b2-4c1d-7000-8000-000000000001",
    title: null,
    preachedOn: null,
    preacher: null,
    series: null,
    live: null,
    working: null,
    platform: null,
    ...patch,
  };
}

const grace = sermon({
  id: "0190a0b2-4c1d-7000-8000-000000000001",
  title: "La gracia que sorprende",
  preacher: PERSON,
  series: SERIES,
  live: { ...REVISION, state: "published" },
});
const hope = sermon({
  id: "0190a0b2-4c1d-7000-8000-000000000002",
  title: "Una esperanza viva",
  working: { ...REVISION, state: "in_review" },
});
const SERMONS = [grace, hope];

describe("filterSermons", () => {
  test("without filters every sermon stays", () => {
    expect(filterSermons(SERMONS, NO_SERMON_FILTERS)).toEqual(SERMONS);
  });

  test("the search reads the title, the preacher and the series, ignoring case", () => {
    const search = (text: string) => filterSermons(SERMONS, { ...NO_SERMON_FILTERS, search: text });
    expect(search("ESPERANZA")).toEqual([hope]);
    expect(search("ana")).toEqual([grace]);
    expect(search("romanos")).toEqual([grace]);
    expect(search("nada")).toEqual([]);
  });

  test("series and preacher keep only the sermons that have them", () => {
    expect(filterSermons(SERMONS, { ...NO_SERMON_FILTERS, seriesId: SERIES.id })).toEqual([grace]);
    expect(filterSermons(SERMONS, { ...NO_SERMON_FILTERS, preacherId: PERSON.id })).toEqual([
      grace,
    ]);
  });

  test("the state filter uses the version in progress before the live one", () => {
    const byStatus = (status: "published" | "in_review") =>
      filterSermons(SERMONS, { ...NO_SERMON_FILTERS, status });
    expect(byStatus("published")).toEqual([grace]);
    expect(byStatus("in_review")).toEqual([hope]);
  });

  test("a sermon with no revision counts as a draft", () => {
    const empty = sermon({});
    expect(filterSermons([empty], { ...NO_SERMON_FILTERS, status: "draft" })).toEqual([empty]);
  });
});
