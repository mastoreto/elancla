import { describe, expect, test } from "bun:test";
import { resolveSubscriberLocale } from "./resolveSubscriberLocale";

const config = { locales: ["es", "en"], defaultLocale: "es" };

describe("resolveSubscriberLocale", () => {
  test("an enabled language is kept", () => {
    expect(resolveSubscriberLocale("en", config)).toBe("en");
  });

  test("a regional variant resolves to its base language", () => {
    expect(resolveSubscriberLocale("en-US", config)).toBe("en");
  });

  test("a language the church does not use falls back to the default", () => {
    expect(resolveSubscriberLocale("pt", config)).toBe("es");
  });
});
