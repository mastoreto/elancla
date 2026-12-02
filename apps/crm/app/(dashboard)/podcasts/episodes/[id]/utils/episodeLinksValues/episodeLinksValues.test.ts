import { describe, expect, test } from "bun:test";
import type { PlatformLinkDto } from "@ancla/contracts";
import {
  hasEpisodeLinksErrors,
  toEpisodeLinksBody,
  toLinksFormValues,
  validateEpisodeLinks,
} from "./episodeLinksValues";

const ID = "11111111-1111-4111-8111-111111111111";
const SPOTIFY_URL = "https://open.spotify.com/episode/abc123";
const APPLE_URL = "https://podcasts.apple.com/ar/podcast/x/id1?i=2";

function link(platform: PlatformLinkDto["platform"], url: string): PlatformLinkDto {
  return {
    id: ID,
    platform,
    externalId: url,
    url,
    thumbnailUrl: null,
    durationSeconds: null,
    platformPublishedAt: null,
    viewCount: null,
    fetchedAt: null,
  };
}

describe("toLinksFormValues", () => {
  test("takes the manual links by platform and ignores YouTube", () => {
    const values = toLinksFormValues([
      link("youtube", "https://www.youtube.com/watch?v=abc"),
      link("spotify", SPOTIFY_URL),
    ]);
    expect(values).toEqual({ spotify: SPOTIFY_URL, apple_podcasts: "" });
  });

  test("an episode without links has empty inputs", () => {
    expect(toLinksFormValues([])).toEqual({ spotify: "", apple_podcasts: "" });
  });
});

describe("toEpisodeLinksBody", () => {
  test("sends only what is typed, trimmed, Spotify first", () => {
    const body = toEpisodeLinksBody({ spotify: "", apple_podcasts: ` ${APPLE_URL} ` });
    expect(body).toEqual({ links: [{ platform: "apple_podcasts", url: APPLE_URL }] });
    expect(toEpisodeLinksBody({ spotify: SPOTIFY_URL, apple_podcasts: APPLE_URL }).links).toEqual([
      { platform: "spotify", url: SPOTIFY_URL },
      { platform: "apple_podcasts", url: APPLE_URL },
    ]);
  });

  test("clearing every input sends an empty list, which removes the links", () => {
    expect(toEpisodeLinksBody({ spotify: "  ", apple_podcasts: "" })).toEqual({ links: [] });
  });
});

describe("validateEpisodeLinks", () => {
  test("empty inputs and links of their own platform are valid", () => {
    expect(hasEpisodeLinksErrors(validateEpisodeLinks({ spotify: "", apple_podcasts: "" }))).toBe(
      false,
    );
    expect(
      hasEpisodeLinksErrors(
        validateEpisodeLinks({ spotify: SPOTIFY_URL, apple_podcasts: APPLE_URL }),
      ),
    ).toBe(false);
  });

  test("points at the platform whose link has the wrong host or is not https", () => {
    const errors = validateEpisodeLinks({
      spotify: "https://example.com/episode/1",
      apple_podcasts: "http://podcasts.apple.com/ar/podcast/x",
    });
    expect(errors.spotify).toContain("Spotify");
    expect(errors.apple_podcasts).toContain("Apple Podcasts");
  });

  test("a link in the wrong field is an error on that field only", () => {
    const errors = validateEpisodeLinks({ spotify: APPLE_URL, apple_podcasts: "" });
    expect(Object.keys(errors)).toEqual(["spotify"]);
  });

  test("text that is not a URL is an error", () => {
    expect(
      validateEpisodeLinks({ spotify: "no es un enlace", apple_podcasts: "" }).spotify,
    ).toBeDefined();
  });
});
