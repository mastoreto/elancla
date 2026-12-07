import { describe, expect, test } from "bun:test";
import { sanityDownloadUrl } from "./uploadRemoteImage";

describe("sanityDownloadUrl", () => {
  test("adds the JPEG parameters to Sanity's CDN, keeping the ones already there", () => {
    expect(
      sanityDownloadUrl(
        "https://cdn.sanity.io/images/p/d/x.png?rect=0,0,10,10",
      ),
    ).toBe(
      "https://cdn.sanity.io/images/p/d/x.png?rect=0%2C0%2C10%2C10&fm=jpg&w=2400&q=85",
    );
  });

  test("leaves any other address untouched", () => {
    expect(sanityDownloadUrl("https://example.com/a.jpg")).toBe(
      "https://example.com/a.jpg",
    );
  });
});
