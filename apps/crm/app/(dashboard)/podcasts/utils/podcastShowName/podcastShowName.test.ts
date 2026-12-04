import { describe, expect, test } from "bun:test";
import { podcastShowName } from "./podcastShowName";

const translation = (name: string) => ({ name, slug: "x", description: null });

describe("podcastShowName", () => {
  test("prefers the default language", () => {
    const show = { translations: { en: translation("Coffee"), es: translation("Café") } };
    expect(podcastShowName(show, "es")).toBe("Café");
  });

  test("falls back to the first language the show has", () => {
    expect(podcastShowName({ translations: { en: translation("Coffee") } }, "es")).toBe("Coffee");
  });

  test("a show without translations is unnamed", () => {
    expect(podcastShowName({ translations: {} }, "es")).toBe("Sin nombre");
  });
});
