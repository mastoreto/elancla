import { describe, expect, test } from "bun:test";
import type {
  PublicLiveDto,
  PublicSermonDto,
  PublicSermonIndexDto,
} from "@ancla/contracts";
import type { PublicClient } from "../publicClient";
import {
  createLiveLoader,
  createSermonIndexLoader,
  createSermonLoader,
} from "./sermons";

const INDEX: PublicSermonIndexDto = {
  locale: "es",
  sermons: [],
  featured: null,
  series: [],
  preachers: [{ name: "Pastor Juan", count: 2 }],
  books: [{ book: "John", count: 2 }],
};
const SERMON = { slug: "la-gracia", title: "La gracia" } as PublicSermonDto;
const LIVE: PublicLiveDto = { live: true, videoId: "abc123", title: "Culto" };
const NOT_LIVE: PublicLiveDto = { live: false };

interface Calls {
  index: string[];
  sermon: { slug: string; locale: string }[];
  live: number;
}

function clientFor(options: {
  index?: (PublicSermonIndexDto | Error)[];
  sermon?: (PublicSermonDto | null | Error)[];
  live?: (PublicLiveDto | Error)[];
  calls?: Calls;
}): PublicClient {
  const {
    index = [INDEX],
    sermon = [null],
    live = [NOT_LIVE],
    calls,
  } = options;
  const log = calls ?? { index: [], sermon: [], live: 0 };
  return {
    getMinistries: async () => {
      throw new Error("not used");
    },
    getMinistry: async () => null,
    getCalendar: async () => {
      throw new Error("not used");
    },
    getSettings: async () => {
      throw new Error("not used");
    },
    getPeople: async () => [],
    subscribeNewsletter: async () => {},
    confirmNewsletter: async () => {},
    unsubscribeNewsletter: async () => {},
    getChallenge: async () => {
      throw new Error("not used");
    },
    getDevotional: async () => null,
    grantPreviewAccess: async () => "",
    checkPreviewAccess: async () => {},
    getVisit: async () => {
      throw new Error("not used");
    },
    getPages: async () => [],
    getPage: async () => null,
    getPosts: async () => {
      throw new Error("not used");
    },
    getPost: async () => null,
    async getSermons(locale) {
      const result = index[Math.min(log.index.length, index.length - 1)];
      log.index.push(locale);
      if (result instanceof Error) throw result;
      return result as PublicSermonIndexDto;
    },
    async getSermon(slug, locale) {
      const result = sermon[Math.min(log.sermon.length, sermon.length - 1)];
      log.sermon.push({ slug, locale });
      if (result instanceof Error) throw result;
      return result as PublicSermonDto | null;
    },
    async getLive() {
      const result = live[Math.min(log.live, live.length - 1)];
      log.live += 1;
      if (result instanceof Error) throw result;
      return result as PublicLiveDto;
    },
    getPodcasts: async () => ({ locale: "es", shows: [] }),
    getPodcastShow: async () => null,
    getAnnouncements: async () => ({ announcements: [] }),
    recordPostView: async () => {},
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

const newCalls = (): Calls => ({ index: [], sermon: [], live: 0 });

describe("createSermonIndexLoader", () => {
  test("returns the index and caches it per locale", async () => {
    const calls = newCalls();
    const { options } = loaderOptions(clientFor({ calls }), { now: 0 });
    const getSermons = createSermonIndexLoader(options);
    expect(await getSermons("es")).toEqual(INDEX);
    expect(await getSermons("es")).toEqual(INDEX);
    await getSermons("en");
    expect(calls.index).toEqual(["es", "en"]);
  });

  test("before the first success serves an empty index in the locale asked", async () => {
    const { options, warnings } = loaderOptions(
      clientFor({ index: [new Error("down")] }),
      { now: 0 },
    );
    const index = await createSermonIndexLoader(options)("en");
    expect(index).toEqual({
      locale: "en",
      sermons: [],
      featured: null,
      series: [],
      preachers: [],
      books: [],
    });
    expect(warnings).toHaveLength(1);
  });

  test("keeps the last good index when the API fails later", async () => {
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor({ index: [INDEX, new Error("down")] }),
      clock,
    );
    const getSermons = createSermonIndexLoader(options);
    await getSermons("es");
    clock.now = 61_000;
    expect(await getSermons("es")).toEqual(INDEX);
  });

  test("without a client serves an empty index and does not touch the network", async () => {
    const { options } = loaderOptions(null, { now: 0 });
    const index = await createSermonIndexLoader(options)("pt");
    expect(index.locale).toBe("pt");
    expect(index.sermons).toEqual([]);
    expect(index.featured).toBeNull();
  });
});

describe("createSermonLoader", () => {
  test("asks the API by slug and locale and caches under slug:locale", async () => {
    const calls = newCalls();
    const { options } = loaderOptions(clientFor({ sermon: [SERMON], calls }), {
      now: 0,
    });
    const getSermon = createSermonLoader(options);
    expect(await getSermon("la-gracia", "es")).toEqual(SERMON);
    expect(await getSermon("la-gracia", "es")).toEqual(SERMON);
    expect(calls.sermon).toEqual([{ slug: "la-gracia", locale: "es" }]);
    await getSermon("la-gracia", "en");
    expect(calls.sermon).toEqual([
      { slug: "la-gracia", locale: "es" },
      { slug: "la-gracia", locale: "en" },
    ]);
  });

  test("a 404 is a successful answer: null, cached for the window", async () => {
    const calls = newCalls();
    const clock = { now: 0 };
    const { options, warnings } = loaderOptions(
      clientFor({ sermon: [null, SERMON], calls }),
      clock,
    );
    const getSermon = createSermonLoader(options);
    expect(await getSermon("nope", "es")).toBeNull();
    expect(await getSermon("nope", "es")).toBeNull();
    expect(calls.sermon).toHaveLength(1);
    expect(warnings).toHaveLength(0);
    clock.now = 61_000;
    expect(await getSermon("nope", "es")).toEqual(SERMON);
  });

  test("keeps the last good sermon when the API fails later", async () => {
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor({ sermon: [SERMON, new Error("down")] }),
      clock,
    );
    const getSermon = createSermonLoader(options);
    await getSermon("la-gracia", "es");
    clock.now = 61_000;
    expect(await getSermon("la-gracia", "es")).toEqual(SERMON);
  });

  test("falls back to null when the API is down before the first success", async () => {
    const { options, warnings } = loaderOptions(
      clientFor({ sermon: [new Error("down")] }),
      { now: 0 },
    );
    expect(await createSermonLoader(options)("x", "es")).toBeNull();
    expect(warnings).toHaveLength(1);
  });

  test("without a client answers null", async () => {
    const { options } = loaderOptions(null, { now: 0 });
    expect(await createSermonLoader(options)("x", "es")).toBeNull();
  });
});

describe("createLiveLoader", () => {
  test("caches the status for 60 s and asks again after the window", async () => {
    const calls = newCalls();
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor({ live: [LIVE, NOT_LIVE], calls }),
      clock,
    );
    const getLive = createLiveLoader(options);
    expect(await getLive()).toEqual(LIVE);
    clock.now = 59_000;
    expect(await getLive()).toEqual(LIVE);
    expect(calls.live).toBe(1);
    clock.now = 60_000;
    expect(await getLive()).toEqual(NOT_LIVE);
    expect(calls.live).toBe(2);
  });

  test("before the first success serves not live", async () => {
    const { options, warnings } = loaderOptions(
      clientFor({ live: [new Error("down")] }),
      { now: 0 },
    );
    expect(await createLiveLoader(options)()).toEqual({ live: false });
    expect(warnings).toHaveLength(1);
  });

  test("keeps the last good status when the API fails later", async () => {
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor({ live: [LIVE, new Error("down")] }),
      clock,
    );
    const getLive = createLiveLoader(options);
    await getLive();
    clock.now = 61_000;
    expect(await getLive()).toEqual(LIVE);
  });

  test("without a client answers not live", async () => {
    const { options } = loaderOptions(null, { now: 0 });
    expect(await createLiveLoader(options)()).toEqual({ live: false });
  });
});
