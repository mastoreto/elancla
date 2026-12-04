import { describe, expect, test } from "bun:test";
import { pickAnnouncementTranslation } from "./pickAnnouncementTranslation";

const snapshot = {
  translations: {
    es: { title: "Hola", body: "" },
    en: { title: "Hello", body: "" },
  },
};

describe("pickAnnouncementTranslation", () => {
  test("serves the requested language", () => {
    expect(
      pickAnnouncementTranslation(snapshot, {
        locale: "en",
        defaultLocale: "es",
      })?.translation.title,
    ).toBe("Hello");
  });

  test("falls back to the default language", () => {
    const picked = pickAnnouncementTranslation(snapshot, {
      locale: "pt",
      defaultLocale: "es",
    });
    expect(picked?.locale).toBe("es");
    expect(picked?.translation.title).toBe("Hola");
  });

  test("is null when it has neither", () => {
    expect(
      pickAnnouncementTranslation(
        { translations: { en: { title: "Hello", body: "" } } },
        { locale: "pt", defaultLocale: "es" },
      ),
    ).toBeNull();
  });
});
