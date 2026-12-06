import { describe, expect, test } from "bun:test";
import type { PublicAnnouncementDto } from "@ancla/contracts";
import type { PublicClient } from "../publicClient";
import { createAnnouncementsLoader } from "./announcements";

const ANNOUNCEMENT: PublicAnnouncementDto = {
  id: "2b1f1c4e-8d0a-4b7e-9a53-0c1d2e3f4a5b",
  title: "Culto de Navidad",
  body: "Te esperamos.",
  endsAt: "2026-12-25T23:00:00.000Z",
};

function clientFor(
  results: (PublicAnnouncementDto[] | Error)[],
  calls: string[] = [],
): PublicClient {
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
    getPodcasts: unused,
    getPodcastShow: unused,
    recordPostView: unused,
    async getAnnouncements(locale) {
      const result = results[Math.min(calls.length, results.length - 1)];
      calls.push(locale);
      if (result instanceof Error) throw result;
      return { announcements: result as PublicAnnouncementDto[] };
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

describe("createAnnouncementsLoader", () => {
  test("returns the announcements and caches them per locale", async () => {
    const calls: string[] = [];
    const { options } = loaderOptions(clientFor([[ANNOUNCEMENT]], calls), {
      now: 0,
    });
    const getAnnouncements = createAnnouncementsLoader(options);
    expect(await getAnnouncements("es")).toEqual([ANNOUNCEMENT]);
    expect(await getAnnouncements("es")).toEqual([ANNOUNCEMENT]);
    await getAnnouncements("en");
    expect(calls).toEqual(["es", "en"]);
  });

  test("asks again once the window has passed", async () => {
    const calls: string[] = [];
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor([[ANNOUNCEMENT], []], calls),
      clock,
    );
    const getAnnouncements = createAnnouncementsLoader(options);
    await getAnnouncements("es");
    clock.now = 61_000;
    expect(await getAnnouncements("es")).toEqual([]);
    expect(calls).toHaveLength(2);
  });

  test("before the first success serves an empty list", async () => {
    const { options, warnings } = loaderOptions(
      clientFor([new Error("down")]),
      { now: 0 },
    );
    expect(await createAnnouncementsLoader(options)("es")).toEqual([]);
    expect(warnings).toHaveLength(1);
  });

  test("keeps the last good list when the API fails later", async () => {
    const clock = { now: 0 };
    const { options } = loaderOptions(
      clientFor([[ANNOUNCEMENT], new Error("down")]),
      clock,
    );
    const getAnnouncements = createAnnouncementsLoader(options);
    await getAnnouncements("es");
    clock.now = 61_000;
    expect(await getAnnouncements("es")).toEqual([ANNOUNCEMENT]);
  });

  test("without a client serves an empty list and does not touch the network", async () => {
    const { options } = loaderOptions(null, { now: 0 });
    expect(await createAnnouncementsLoader(options)("pt")).toEqual([]);
  });
});
