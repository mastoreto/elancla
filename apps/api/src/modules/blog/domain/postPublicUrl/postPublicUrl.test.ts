import { describe, expect, test } from "bun:test";
import { postPublicUrl } from "./postPublicUrl";

describe("postPublicUrl", () => {
  test("uses the date the post first went live in the organization's zone", () => {
    expect(
      postPublicUrl({
        origin: "https://elancla.org/",
        // 02:00 UTC on the 30th is still the 29th in Santiago.
        firstLiveAt: new Date("2026-04-30T02:00:00Z"),
        timeZone: "America/Santiago",
        slug: "esperar-bien",
      }),
    ).toBe("https://elancla.org/blog/2026/04/29/esperar-bien");
  });
});
