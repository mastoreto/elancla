import { describe, expect, test } from "bun:test";
import { buildNewsletterLinks } from "./newsletterLinks";

const spanish = buildNewsletterLinks({
  publicSiteUrl: "https://elancla.example/",
  locale: "es",
  defaultLocale: "es",
});
const english = buildNewsletterLinks({
  publicSiteUrl: "https://elancla.example",
  locale: "en",
  defaultLocale: "es",
});

describe("buildNewsletterLinks", () => {
  test("the default language has no prefix", () => {
    expect(spanish.confirmUrl("a b")).toBe(
      "https://elancla.example/newsletter/confirmar?token=a%20b",
    );
    expect(spanish.unsubscribePageUrl("t")).toBe(
      "https://elancla.example/newsletter/baja?token=t",
    );
    expect(spanish.postUrl({ urlDate: "2026-04-29", slug: "mi-post" })).toBe(
      "https://elancla.example/blog/2026/04/29/mi-post",
    );
  });

  test("another language goes under its own prefix", () => {
    expect(english.confirmUrl("t")).toBe(
      "https://elancla.example/en/newsletter/confirmar?token=t",
    );
    expect(english.postUrl({ urlDate: "2026-04-29", slug: "my-post" })).toBe(
      "https://elancla.example/en/blog/2026/04/29/my-post",
    );
  });

  test("the one-click endpoint is never localized", () => {
    expect(english.unsubscribeEndpointUrl("t")).toBe(
      "https://elancla.example/api/newsletter/unsubscribe?token=t",
    );
  });
});
