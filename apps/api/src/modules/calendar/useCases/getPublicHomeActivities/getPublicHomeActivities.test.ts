import { describe, expect, test } from "bun:test";
import type { PublicActivityRow } from "../../data";
import { titleOf } from "./getPublicHomeActivities";

const activityWith = (titles: Record<string, string>): PublicActivityRow =>
  ({
    translations: Object.entries(titles).map(([locale, title]) => ({
      locale,
      title,
    })),
  }) as PublicActivityRow;

describe("titleOf", () => {
  const activity = activityWith({ es: "Culto", en: "Service" });

  test("uses the served language", () => {
    expect(titleOf(activity, "en", "es")).toBe("Service");
  });

  test("falls back to the default language", () => {
    expect(titleOf(activity, "pt", "es")).toBe("Culto");
  });

  test("falls back to any translation, then to empty", () => {
    expect(titleOf(activityWith({ en: "Service" }), "pt", "es")).toBe(
      "Service",
    );
    expect(titleOf(activityWith({}), "pt", "es")).toBe("");
  });
});
