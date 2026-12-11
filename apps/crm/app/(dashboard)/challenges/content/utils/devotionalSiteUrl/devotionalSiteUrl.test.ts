import { describe, expect, test } from "bun:test";
import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { devotionalSiteUrl } from "./devotionalSiteUrl";

type Revision = NonNullable<ChallengeDevotionalListItemDto["live"]>;
const published = { state: "published" } as Revision;
const NOW = new Date("2027-01-15T12:00:00Z");
const OUT = {
  live: published,
  slug: "volver",
  releaseAt: "2027-01-14T09:00:00.000Z",
};
const CONTEXT = { siteUrl: "https://desafio.example/", editionStatus: "live", now: NOW } as const;

describe("devotionalSiteUrl", () => {
  test("is the address on the site once it is published, released and the edition is live", () => {
    expect(devotionalSiteUrl(OUT, CONTEXT)).toBe("https://desafio.example/devocionales/volver");
  });

  test("is null before its release moment", () => {
    expect(
      devotionalSiteUrl({ ...OUT, releaseAt: "2027-01-16T09:00:00.000Z" }, CONTEXT),
    ).toBeNull();
  });

  test("is null when it is not published, has no slug or the site has no address", () => {
    expect(devotionalSiteUrl({ ...OUT, live: null }, CONTEXT)).toBeNull();
    expect(
      devotionalSiteUrl({ ...OUT, live: { state: "paused" } as Revision }, CONTEXT),
    ).toBeNull();
    expect(devotionalSiteUrl({ ...OUT, slug: null }, CONTEXT)).toBeNull();
    expect(devotionalSiteUrl(OUT, { ...CONTEXT, siteUrl: null })).toBeNull();
  });

  test("is null when the edition is not the one the site shows", () => {
    expect(devotionalSiteUrl(OUT, { ...CONTEXT, editionStatus: "paused" })).toBeNull();
  });
});
