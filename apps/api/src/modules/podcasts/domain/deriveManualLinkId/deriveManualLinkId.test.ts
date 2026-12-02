import { describe, expect, test } from "bun:test";
import { deriveManualLinkId } from "./deriveManualLinkId";

describe("deriveManualLinkId", () => {
  test("a Spotify link is identified by its last path segment, without the query", () => {
    expect(
      deriveManualLinkId(
        "spotify",
        "https://open.spotify.com/episode/4rOoJ6Egrf8K2IrywzwOMk?si=abc",
      ),
    ).toBe("4rOoJ6Egrf8K2IrywzwOMk");
  });

  test("an Apple link is identified by the episode parameter, else by the show", () => {
    expect(
      deriveManualLinkId(
        "apple_podcasts",
        "https://podcasts.apple.com/ar/podcast/nombre/id123?i=1000700",
      ),
    ).toBe("1000700");
    expect(
      deriveManualLinkId(
        "apple_podcasts",
        "https://podcasts.apple.com/ar/podcast/nombre/id123",
      ),
    ).toBe("id123");
  });

  test("a link that names nothing has no identifier", () => {
    expect(deriveManualLinkId("spotify", "https://open.spotify.com/")).toBe(
      null,
    );
    expect(deriveManualLinkId("spotify", "not a url")).toBe(null);
  });
});
