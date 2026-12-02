import { afterEach, describe, expect, test } from "bun:test";
import { createYoutubePlatform } from "../createYoutubePlatform";
import { VIDEO_PLATFORM_CONTRACT_IDS as IDS } from "../videoPlatformContractIds";
import { getVideoPlatform, setVideoPlatformForTests } from "./getVideoPlatform";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
  setVideoPlatformForTests(undefined);
});

describe("getVideoPlatform", () => {
  test("under APP_ENV=test without YOUTUBE_API_KEY it serves recorded responses with no network", async () => {
    // .env.test sets APP_ENV=test and no key; any real request would throw.
    globalThis.fetch = (async () => {
      throw new Error("the network must not be used");
    }) as unknown as typeof fetch;
    const platform = getVideoPlatform();
    expect(platform).not.toBeNull();
    expect(await platform?.getVideo(IDS.publicVideoId)).toMatchObject({
      id: IDS.publicVideoId,
    });
  });

  test("tests can inject a platform, or null, and restore the default", () => {
    const platform = createYoutubePlatform({
      apiKey: "key",
      fetch: async () => Response.json({}),
    });
    setVideoPlatformForTests(platform);
    expect(getVideoPlatform()).toBe(platform);
    setVideoPlatformForTests(null);
    expect(getVideoPlatform()).toBeNull();
    setVideoPlatformForTests(undefined);
    expect(getVideoPlatform()).not.toBeNull();
  });
});
