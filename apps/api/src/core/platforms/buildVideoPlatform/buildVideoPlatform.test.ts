import { describe, expect, test } from "bun:test";
import { VIDEO_PLATFORM_CONTRACT_IDS as IDS } from "../videoPlatformContractIds";
import { buildVideoPlatform } from "./buildVideoPlatform";

const neverCalled = async (): Promise<Response> => {
  throw new Error("the network must not be used");
};

describe("buildVideoPlatform", () => {
  test("APP_ENV=test without a key serves recorded responses and never hits the network", async () => {
    const platform = buildVideoPlatform({
      appEnv: "test",
      youtubeApiKey: "",
      fetch: neverCalled,
    });
    expect(platform).not.toBeNull();
    expect(await platform?.getVideo(IDS.publicVideoId)).toMatchObject({
      id: IDS.publicVideoId,
    });
    expect(await platform?.getVideo(IDS.privateVideoId)).toBe("private");
    expect(await platform?.getVideo(IDS.missingVideoId)).toBe("not_found");
    const uploads = await platform?.listRecentUploads(IDS.offlineChannelId, 50);
    expect(uploads?.map((upload) => upload.id)).toContain(IDS.publicVideoId);
  });

  test.each([
    "local",
    "development",
    "production",
    "",
  ])("APP_ENV=%p without a key is null: recorded responses are never wired", (appEnv) => {
    expect(
      buildVideoPlatform({ appEnv, youtubeApiKey: "", fetch: neverCalled }),
    ).toBeNull();
  });

  test.each([
    "test",
    "production",
  ])("APP_ENV=%p with a key uses the given fetch, not the recorded one", async (appEnv) => {
    const requested: string[] = [];
    const platform = buildVideoPlatform({
      appEnv,
      youtubeApiKey: "real-key",
      fetch: async (url) => {
        requested.push(url);
        return Response.json({ items: [] });
      },
    });
    // The recorded fetch would know this video; the injected one answers with no items.
    expect(await platform?.getVideo(IDS.publicVideoId)).toBe("not_found");
    expect(requested).toHaveLength(1);
    expect(new URL(requested[0] ?? "").searchParams.get("key")).toBe(
      "real-key",
    );
  });
});
