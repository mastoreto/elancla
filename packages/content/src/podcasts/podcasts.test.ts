import { describe, expect, test } from "bun:test";
import type {
  PublicPodcastIndexDto,
  PublicPodcastShowDto,
} from "@ancla/contracts";
import type { PublicClient } from "../publicClient";
import { createPodcastIndexLoader, createPodcastShowLoader } from "./podcasts";

const INDEX: PublicPodcastIndexDto = {
  locale: "es",
  shows: [
    {
      slug: "el-ancla-habla",
      name: "El Ancla habla",
      description: null,
      locale: "es",
      cover: null,
      hosts: [{ name: "Ana" }],
      episodeCount: 2,
    },
  ],
};
const SHOW = {
  slug: "el-ancla-habla",
  name: "El Ancla habla",
} as PublicPodcastShowDto;

interface Calls {
  index: string[];
  show: { slug: string; locale: string }[];
}

function clientFor(options: {
  index?: (PublicPodcastIndexDto | Error)[];
  show?: (PublicPodcastShowDto | null | Error)[];
  calls?: Calls;
}): PublicClient {
  const { index = [INDEX], show = [null], calls } = options;
  const log = calls ?? { index: [], show: [] };
  const unused = async (): Promise<never> => {
    throw new Error("not used");
  };
  return {
    getMinistries: unused,
    getMinistry: unused,
    getCalendar: unused,
    getSettings: unused,
    getPeople: unused,
    subscribeNewsletter: unused,
    confirmNewsletter: unused,
    unsubscribeNewsletter: unused,
    getChallenge: unused,
    getDevotional: async () => null,
    grantPreviewAccess: unused,
    checkPreviewAccess: unused,
    getVisit: unused,
    getPages: unused,
    getPage: unused,
    getPosts: unused,
    getPost: unused,
    getSermons: unused,
    getSermon: unused,
    getLive: unused,
    getAnnouncements: unused,
    recordPostView: unused,
    async getPodcasts(locale) {
      const result = index[Math.min(log.index.length, index.length - 1)];
      log.index.push(locale);
      if (result instanceof Error) throw result;
      return result as PublicPodcastIndexDto;
    },
    async getPodcastShow(slug, locale) {
      const result = show[Math.min(log.show.length, show.length - 1)];
      log.show.push({ slug, locale });
      if (result instanceof Error) throw result;
      return result as PublicPodcastShowDto | null;
    },
  };
}

function loaderOptions(client: PublicClient | null, clock: { now: number }) {
  const warnings: string[] = [];
  return {
    options: {
      client,
      now: () => clock.now,
      warn: (message: string) => warnings.push(message),
    },
    warnings,
  };
}

const newCalls = (): Calls => ({ index: [], show: [] });

describe("createPodcastIndexLoader", () => {
  test("returns the index and caches it per locale", async () => {
    const calls = newCalls();
    const { options } = loaderOptions(clientFor({ calls }), { now: 0 });
    const getPodcasts = createPodcastIndexLoader(options);
    expect(await getPodcasts("es")).toEqual(INDEX);
    expect(await getPodcasts("es")).toEqual(INDEX);
    await getPodcasts("en");
    expect(calls.index).toEqual(["es", "en"]);
  });

  test("before the first success serves an empty index in the locale asked", async () => {
    const { options, warnings } = loaderOptions(
      clientFor({ index: [new Error("down")] }),
      { now: 0 },
    );
    expect(await createPodcastIndexLoader(options)("en")).toEqual({
      locale: "en",
      shows: [],
    });
    expect(warnings).toHaveLength(1);
  });

  test("keeps the last good index when the API fails later", async () => {
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor({ index: [INDEX, new Error("down")] }),
      clock,
    );
    const getPodcasts = createPodcastIndexLoader(options);
    await getPodcasts("es");
    clock.now = 61_000;
    expect(await getPodcasts("es")).toEqual(INDEX);
  });

  test("without a client serves an empty index and does not touch the network", async () => {
    const { options } = loaderOptions(null, { now: 0 });
    expect(await createPodcastIndexLoader(options)("pt")).toEqual({
      locale: "pt",
      shows: [],
    });
  });
});

describe("createPodcastShowLoader", () => {
  test("asks the API by slug and locale and caches under slug:locale", async () => {
    const calls = newCalls();
    const { options } = loaderOptions(clientFor({ show: [SHOW], calls }), {
      now: 0,
    });
    const getPodcastShow = createPodcastShowLoader(options);
    expect(await getPodcastShow("el-ancla-habla", "es")).toEqual(SHOW);
    expect(await getPodcastShow("el-ancla-habla", "es")).toEqual(SHOW);
    expect(calls.show).toEqual([{ slug: "el-ancla-habla", locale: "es" }]);
    await getPodcastShow("el-ancla-habla", "en");
    expect(calls.show).toEqual([
      { slug: "el-ancla-habla", locale: "es" },
      { slug: "el-ancla-habla", locale: "en" },
    ]);
  });

  test("a 404 is a successful answer: null, cached for the window", async () => {
    const calls = newCalls();
    const clock = { now: 0 };
    const { options, warnings } = loaderOptions(
      clientFor({ show: [null, SHOW], calls }),
      clock,
    );
    const getPodcastShow = createPodcastShowLoader(options);
    expect(await getPodcastShow("nope", "es")).toBeNull();
    expect(await getPodcastShow("nope", "es")).toBeNull();
    expect(calls.show).toHaveLength(1);
    expect(warnings).toHaveLength(0);
    clock.now = 61_000;
    expect(await getPodcastShow("nope", "es")).toEqual(SHOW);
  });

  test("keeps the last good show when the API fails later", async () => {
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor({ show: [SHOW, new Error("down")] }),
      clock,
    );
    const getPodcastShow = createPodcastShowLoader(options);
    await getPodcastShow("el-ancla-habla", "es");
    clock.now = 61_000;
    expect(await getPodcastShow("el-ancla-habla", "es")).toEqual(SHOW);
  });

  test("falls back to null when the API is down before the first success", async () => {
    const { options, warnings } = loaderOptions(
      clientFor({ show: [new Error("down")] }),
      { now: 0 },
    );
    expect(await createPodcastShowLoader(options)("x", "es")).toBeNull();
    expect(warnings).toHaveLength(1);
  });

  test("without a client answers null", async () => {
    const { options } = loaderOptions(null, { now: 0 });
    expect(await createPodcastShowLoader(options)("x", "es")).toBeNull();
  });
});
