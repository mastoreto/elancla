import { describe, expect, test } from "bun:test";
import { youtubeChannelIdError } from "./youtubeChannelIdError";

const CHANNEL_ID = "UCabcdefghijklmnopqrstuv";

describe("youtubeChannelIdError", () => {
  test("a blank value means no channel and is valid", () => {
    expect(youtubeChannelIdError("")).toBeUndefined();
    expect(youtubeChannelIdError("   ")).toBeUndefined();
  });

  test("accepts a channel id, ignoring surrounding spaces", () => {
    expect(CHANNEL_ID).toHaveLength(24);
    expect(youtubeChannelIdError(CHANNEL_ID)).toBeUndefined();
    expect(youtubeChannelIdError(` ${CHANNEL_ID} `)).toBeUndefined();
    expect(youtubeChannelIdError("UC-_abcdefghijklmnopqrst")).toBeUndefined();
  });

  test("rejects links, handles and ids of the wrong shape", () => {
    expect(youtubeChannelIdError("https://youtube.com/@iglesia")).toBeDefined();
    expect(youtubeChannelIdError("@iglesia")).toBeDefined();
    expect(youtubeChannelIdError("UCshort")).toBeDefined();
    expect(youtubeChannelIdError(`${CHANNEL_ID}x`)).toBeDefined();
    expect(youtubeChannelIdError(`XC${CHANNEL_ID.slice(2)}`)).toBeDefined();
  });
});
