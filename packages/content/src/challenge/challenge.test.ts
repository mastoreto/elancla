import { describe, expect, test } from "bun:test";
import type { PublicClient } from "../publicClient";
import {
  createChallengeLoader,
  createDevotionalLoader,
  emptyChallenge,
} from "./challenge";

const challenge = {
  ...emptyChallenge("es"),
  siteUrl: "https://desafio.example",
};

function fakeClient(overrides: Partial<PublicClient>): PublicClient {
  return overrides as PublicClient;
}

describe("challenge loaders", () => {
  test("without a client there is no edition and no network", async () => {
    expect(await createChallengeLoader({ client: null })("es")).toEqual(
      emptyChallenge("es"),
    );
    expect(
      await createDevotionalLoader({ client: null })("x", "es"),
    ).toBeNull();
  });

  test("keeps the last good answer when the API fails", async () => {
    let fail = false;
    let clock = 0;
    const load = createChallengeLoader({
      client: fakeClient({
        getChallenge: async () => {
          if (fail) throw new Error("down");
          return challenge;
        },
      }),
      ttlMs: 10,
      now: () => clock,
      warn: () => {},
    });
    expect(await load("es")).toEqual(challenge);
    fail = true;
    clock = 100;
    expect(await load("es")).toEqual(challenge);
  });

  test("asks the devotional by slug and locale", async () => {
    const asked: string[] = [];
    const load = createDevotionalLoader({
      client: fakeClient({
        getDevotional: async (slug, locale) => {
          asked.push(`${slug}/${locale}`);
          return null;
        },
      }),
    });
    expect(await load("gracia", "en")).toBeNull();
    expect(asked).toEqual(["gracia/en"]);
  });
});
